
import re
import json
import os

from flask import Flask, request, jsonify
from flask_cors import CORS

from dotenv import load_dotenv
from google import genai

app = Flask(__name__)
CORS(app)
load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

client = None

if GEMINI_API_KEY:
    client = genai.Client(api_key=GEMINI_API_KEY)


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

    project_request = data["project_request"]

    if not isinstance(project_request, str):
        return jsonify({
            "error": "Project request must be text."
        }), 400

    project_request = project_request.strip()

    if not project_request:
        return jsonify({
            "error": "Project request cannot be empty."
        }), 400

    # Split client request into sentences
    sentences = re.split(r'(?<=[.!?])\s+', project_request)
    sentences = [s.strip() for s in sentences if s.strip()]

    confirmed = []
    unclear = []
    missing = []
    questions = []

    evidence = []
    functional_requirements = []
    non_functional_requirements = []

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

    non_functional_keywords = [
        "performance",
        "security",
        "secure",
        "fast",
        "speed",
        "reliable",
        "reliability",
        "scalable",
        "scalability",
        "accessible",
        "accessibility",
        "responsive"
    ]

    # Analyze each sentence
    for sentence in sentences:

        lower_sentence = sentence.lower()

        is_unclear = any(
            word in lower_sentence for word in vague_words
        )

        if is_unclear:
            unclear.append(sentence)

            reason = (
                "This statement contains vague wording. "
                "More specific details are needed."
            )

            status = "Unclear"

            questions.append({
    "id": f"unclear_{len(questions)}",
    "type": "unclear",
    "requirement": sentence,
    "text": f"What exactly do you mean by: '{sentence}'?"
})
        else:
            confirmed.append(sentence)

            reason = (
                "The client has explicitly mentioned this requirement."
            )

            status = "Confirmed"

        # Store exact evidence and classification reason
        evidence.append({
            "requirement": sentence,
            "evidence": sentence,
            "status": status,
            "reason": reason
        })

        # Separate functional and non-functional requirements
        if any(
            keyword in lower_sentence
            for keyword in non_functional_keywords
        ):
            non_functional_requirements.append(sentence)
        else:
            functional_requirements.append(sentence)

    # Check for missing project information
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
            questions.append({
    "id": f"missing_{len(missing)}",
    "type": "missing",
    "requirement": missing_text,
    "text": question
})

    analysis = {
        "confirmed": confirmed,
        "unclear": unclear,
        "missing": missing,
        "questions": questions,
        "evidence": evidence,
        "functional_requirements": functional_requirements,
        "non_functional_requirements": non_functional_requirements
    }

    return jsonify({
        "message": "Requirement analysis completed successfully.",
        "analysis": json.dumps(analysis)
    })


@app.route("/clarify", methods=["POST"])
def clarify():

    data = request.get_json()

    if not data:
        return jsonify({"error": "Request data is required."}), 400

    answers = data.get("answers")
    project_request = data.get("project_request")
    analysis = data.get("analysis")

    if not isinstance(answers, list):
        return jsonify({"error": "Answers must be a list."}), 400

    if not isinstance(project_request, str) or not project_request.strip():
        return jsonify({"error": "Valid project request is required."}), 400

    if not isinstance(analysis, dict):
        return jsonify({"error": "Valid analysis is required."}), 400

    unclear = analysis.get("unclear", [])
    missing = analysis.get("missing", [])
    questions = analysis.get("questions", [])
    confirmed = analysis.get("confirmed", [])
    evidence = analysis.get("evidence", [])

    if not all(isinstance(x, list) for x in [
        unclear, missing, questions, confirmed, evidence
    ]):
        return jsonify({"error": "Invalid analysis format."}), 400

    updated_answers = {}

    question_by_id = {
        question.get("id"): question
        for question in questions
        if isinstance(question, dict)
    }

    for item in answers:
        if not isinstance(item, dict):
            continue

        question_id = item.get("questionId")
        answer = item.get("answer")

        if (
            isinstance(question_id, str)
            and question_id in question_by_id
            and isinstance(answer, str)
            and answer.strip()
        ):
            updated_answers[question_id] = answer.strip()

    if not updated_answers:
        return jsonify({"error": "Please provide valid answers."}), 400

    updated_unclear = unclear.copy()
    updated_missing = missing.copy()
    updated_confirmed = confirmed.copy()
    updated_evidence = [item.copy() for item in evidence]
    updated_questions = questions.copy()

    updated_functional = analysis.get(
        "functional_requirements", []
    ).copy()

    updated_non_functional = analysis.get(
        "non_functional_requirements", []
    ).copy()

    answered_question_ids = set()

    for question_id, answer in updated_answers.items():

        question = question_by_id[question_id]

        question_type = question.get("type")
        requirement = question.get("requirement")

        if question_type == "unclear":

            if requirement in updated_unclear:
                updated_unclear.remove(requirement)

            clarified_requirement = (
                requirement + " Client clarification: " + answer
            )

            updated_confirmed.append(clarified_requirement)

            if requirement in updated_functional:
                updated_functional.remove(requirement)
                updated_functional.append(clarified_requirement)

            elif requirement in updated_non_functional:
                updated_non_functional.remove(requirement)
                updated_non_functional.append(clarified_requirement)

            for evidence_item in updated_evidence:
                if evidence_item.get("evidence") == requirement:
                    evidence_item["status"] = "Confirmed"
                    evidence_item["reason"] = (
                        "Updated using the client's clarification."
                    )
                    evidence_item["clarification"] = answer
                    break

        elif question_type == "missing":

            if requirement in updated_missing:
                updated_missing.remove(requirement)

            updated_confirmed.append(
                "Client decision: " + answer
            )

        answered_question_ids.add(question_id)

    updated_questions = [
        question
        for question in updated_questions
        if question.get("id") not in answered_question_ids
    ]

    updated_analysis = {
        **analysis,
        "confirmed": updated_confirmed,
        "unclear": updated_unclear,
        "missing": updated_missing,
        "questions": updated_questions,
        "evidence": updated_evidence,
        "functional_requirements": updated_functional,
        "non_functional_requirements": updated_non_functional,
    }

    return jsonify({
        "message": "Requirements updated successfully.",
        "analysis": updated_analysis
    })


if __name__ == "__main__":
    app.run(debug=True)
