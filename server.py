from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv
from werkzeug.utils import secure_filename

from langchain_cohere import ChatCohere
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_community.vectorstores import Chroma
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter 
from langchain_google_genai import GoogleGenerativeAIEmbeddings

load_dotenv()
os.environ["CO_API_KEY"] = os.getenv("CO_API_KEY")
os.environ["GOOGLE_API_KEY"] = os.getenv("GOOGLE_API_KEY")

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

embeddings = GoogleGenerativeAIEmbeddings(model="models/text-embedding-004", max_retries=6)
db = Chroma(persist_directory="./general_kb", embedding_function=embeddings, collection_name="general_knowledge")
llm = ChatCohere(model="command-a-03-2025")

def refine_query(query):
    prompt = ChatPromptTemplate.from_template(
        "Convert this general user query into a highly descriptive search term for a vector database: {query}"
    )
    chain = prompt | llm | StrOutputParser()
    return chain.invoke({"query": query})

@app.post("/upload")
def upload_file():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    
    file = request.files['file']
    session_id = request.form.get("session_id", "default_session")
    
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400

    if file:
        filename = secure_filename(file.filename)
        file_path = os.path.join(UPLOAD_FOLDER, filename)
        file.save(file_path)

        try:
            loader = PyPDFLoader(file_path)
            docs = loader.load()

            text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
            chunks = text_splitter.split_documents(docs)

            for chunk in chunks:
                chunk.metadata["session_id"] = session_id

            db.add_documents(chunks)
            
            return jsonify({
                "message": f"Successfully indexed {filename} for session {session_id}",
                "chunks_added": len(chunks)
            }), 200
        except Exception as e:
            return jsonify({"error": str(e)}), 500

@app.post("/ask")
def handle_query():
    data = request.json
    user_query = data.get("question")
    session_id = data.get("session_id", "default_session")
    
    search_term = refine_query(user_query)
    
    docs = db.similarity_search(
        search_term, 
        k=4, 
        filter={"session_id": session_id} 
    )
    
    context = "\n\n".join([d.page_content for d in docs])
    sources = list(set([os.path.basename(d.metadata.get('source', 'Unknown')) for d in docs]))
    
    if not docs:
        return jsonify({
            "answer": "I don't see any uploaded documents for this session. Please upload a file first!",
            "refined_query": search_term,
            "sources": []
        })

    prompt = ChatPromptTemplate.from_template(
        "You are a helpful assistant. Answer using ONLY the context.\n\n"
        "Context: {context}\n\nQuestion: {question}"
    )
    chain = prompt | llm | StrOutputParser()
    answer = chain.invoke({"context": context, "question": user_query})
    
    return jsonify({
        "answer": answer, 
        "refined_query": search_term,
        "sources": sources
    })

@app.post("/feedback")
def record_feedback():
    feedback = request.json
    print(f"User Feedback Received: {feedback}") 
    return jsonify({"status": "captured"})

if __name__ == "__main__":
    app.run(port=8000, debug=True)
