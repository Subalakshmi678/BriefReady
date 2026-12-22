
import re
import json
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)


@app.route("/")
def home():
    return jsonify({
        "message": "BriefReady backend is running in free mode!"
    })


@app.route("/analyze", methods=["POST"])
def analyze():

    data = request.get_json()

    if not data or "project_request" not in data:
        return jsonify({
            "error": "Project request is required."
        }), 400

    project_request = data["project_request"].strip()

    if not project_request:
        return jsonify({
            "error": "Project request cannot be empty."
        }), 400

    # Split the client's request into sentences
    sentences = re.split(r'(?<=[.!?])\s+', project_request)
    sentences = [s.strip() for s in sentences if s.strip()]

    confirmed = []
    unclear = []
    missing = []
    questions = []

    # Words that may indicate vague requirements
    vague_words = [
        "user-friendly",
        "modern",
        "attractive",
        "fast",
        "easy",
        "simple",
        "affordable",
        "soon",
        "good",
        "better",
        "etc"
    ]

    # Identify confirmed and unclear statements
    for sentence in sentences:

        lower_sentence = sentence.lower()

        if any(word in lower_sentence for word in vague_words):
            unclear.append(sentence)
        else:
            confirmed.append(sentence)

    # Check for important project information
    checks = [
        (
            ["deadline", "by ", "before ", "within "],
            "Project deadline is not specified.",
            "What is the expected project completion date?"
        ),
        (
            ["budget", "cost", "price range"],
            "Project budget is not specified.",
            "What is the expected project budget?"
        ),
        (
            ["design", "colour", "color", "layout", "reference"],
            "Design preferences or references are not specified.",
            "Do you have any preferred design, colours, or reference websites?"
        ),
        (
            ["login", "sign in", "sign up", "account"],
            "User account and login requirements are not specified.",
            "Should users be able to create accounts and log in?"
        ),
        (
            ["payment", "checkout", "pay online"],
            "Payment method requirements are not specified.",
            "Which payment methods should the website support?"
        ),
        (
            ["admin", "dashboard", "manage products"],
            "Admin management requirements are not specified.",
            "Do you need an admin dashboard to manage products and orders?"
        ),
        (
            ["content", "images", "product descriptions"],
            "Content and product information responsibilities are not specified.",
            "Who will provide the product images, descriptions, and other content?"
        )
    ]

    lower_request = project_request.lower()

    for keywords, missing_text, question in checks:

        if not any(keyword in lower_request for keyword in keywords):
            missing.append(missing_text)
            questions.append(question)

    # Add clarification questions for vague statements
    for sentence in unclear:
        questions.append(
            f"What exactly do you mean by: '{sentence}'?"
        )

    analysis = {
        "confirmed": confirmed,
        "unclear": unclear,
        "missing": missing,
        "questions": questions
    }

    return jsonify({
        "message": "Rule-based analysis completed successfully.",
        "analysis": json.dumps(analysis)
    })


if __name__ == "__main__":
    app.run(debug=True)
