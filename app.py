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

@app.route("/test-gemini", methods=["GET"])
def test_gemini():

    if not client:
        return jsonify({
            "status": "error",
            "message": "Gemini API key not found."
        }), 500

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents="Reply with exactly: BriefReady AI Connected"
        )

        return jsonify({
            "status": "success",
            "response": response.text
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500


def analyze_with_gemini(project_request):

    prompt = f"""
You are a professional software business analyst.

Analyze this client project request comprehensively:

{project_request}

Return ONLY valid JSON. No Markdown or code fences.

Use this exact structure:

{{
    "confirmed": [],
    "unclear": [],
    "missing": [],
    "questions": [],
    "evidence": [],
    "functional_requirements": [],
    "non_functional_requirements": []
}}

Instructions:

1. Identify every explicitly stated requirement.
2. Identify vague, ambiguous and incomplete requirements.
3. Preserve exact client sentences as evidence.
4. Separate functional and non-functional requirements.
5. Identify important missing project decisions.
6. Generate as many relevant questions as necessary.
7. There is no fixed question limit.
8. Check project goals, users, features, security,
   database, integrations, payments and deployment.
9. Check budget, deadline, milestones and deliverables.
10. Do not ask questions already answered by the client.
11. Do not invent requirements or decisions.
12. Avoid duplicate questions.

Every question must contain:
id, type, requirement, text.

Question type must be "unclear" or "missing".

Every evidence item must contain:
requirement, evidence, status, reason.

Status must be "Confirmed" or "Unclear".

Be comprehensive and specific.
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    result = response.text.strip()

    if result.startswith("```"):
        result = result.split("\n", 1)[1]
        result = result.rsplit("```", 1)[0].strip()

    analysis = json.loads(result)

    required_keys = [
        "confirmed",
        "unclear",
        "missing",
        "questions",
        "evidence",
        "functional_requirements",
        "non_functional_requirements"
    ]

    for key in required_keys:
        if key not in analysis or not isinstance(analysis[key], list):
            raise ValueError(f"Invalid Gemini analysis: {key}")

    return analysis
def calculate_readiness_score(analysis):

    confirmed_count = len(analysis.get("confirmed", []))
    unclear_count = len(analysis.get("unclear", []))
    missing_count = len(analysis.get("missing", []))

    total_count = (
        confirmed_count +
        unclear_count +
        missing_count
    )

    if total_count == 0:
        return 0

    score = (confirmed_count / total_count) * 100

    return round(score)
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
    
    # Try AI-based analysis first
    
    # Try AI-based analysis first
    if client:
        try:
            ai_analysis = analyze_with_gemini(project_request)
            print("SUCCESS: Gemini AI analysis completed!")

            # Ensure every clarification question has an ID
            for index, question in enumerate(ai_analysis["questions"]):
                question["id"] = f"ai_question_{index}"

            return jsonify({
                "message": "AI requirement analysis completed successfully.",
                "analysis": json.dumps(ai_analysis),
                "readiness_score": calculate_readiness_score(ai_analysis)
            })

        except Exception as e:
            print("Gemini analysis failed. Using rule-based fallback:", e)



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
    "analysis": json.dumps(analysis),
    "readiness_score": calculate_readiness_score(analysis)
})

def clarify_with_gemini(project_request, analysis, answers):

    prompt = f"""
You are an expert software project requirement analyst.

Original client request:
{project_request}

Current requirement analysis:
{json.dumps(analysis)}

Client clarification answers:
{json.dumps(answers)}

Update the requirement analysis using the client's answers.

Return ONLY valid JSON. Do not use Markdown or code fences.

Use exactly this structure:

{{
    "confirmed": [],
    "unclear": [],
    "missing": [],
    "questions": [],
    "evidence": [],
    "functional_requirements": [],
    "non_functional_requirements": []
}}

Rules:
1. Use the client's answers to resolve unclear requirements.
2. Move resolved requirements into confirmed.
3. Keep unanswered or unresolved requirements in unclear.
4. Remove missing decisions only when the client provides the information.
5. Update evidence and explain how clarification changed the requirement.
6. Preserve the original evidence wherever possible.
7. Update functional and non-functional requirements.

8. IMPORTANT: Preserve ALL existing unanswered clarification
   questions from the current requirement analysis.

9. Remove an existing question ONLY when the client has
   provided a sufficient answer to that specific question.

10. Do not remove, skip or combine unanswered questions
    just to reduce the number of questions.

11. Generate additional relevant questions if important
    project information is still missing or unclear.

12. There is no fixed question limit. Be comprehensive.

13. Check all important areas including project scope,
    features, users, security, database, integrations,
    payments, deployment, budget, timeline, milestones
    and deliverables.

14. Never invent client decisions or requirements.

15. Avoid duplicate questions.

16. Every question must contain id, type, requirement and text.

17. Question type must be unclear or missing.
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    result = response.text.strip()

    if result.startswith("```"):
        result = result.split("\n", 1)[1]
        result = result.rsplit("```", 1)[0].strip()

    updated_analysis = json.loads(result)

    required_keys = [
        "confirmed",
        "unclear",
        "missing",
        "questions",
        "evidence",
        "functional_requirements",
        "non_functional_requirements"
    ]

    for key in required_keys:
        if key not in updated_analysis or not isinstance(updated_analysis[key], list):
            raise ValueError(f"Invalid Gemini clarification: {key}")

    return updated_analysis
# =====================================
# CHANGE IMPACT DETECTION
# =====================================


def detect_change_impacts(previous_analysis, updated_analysis, answers):

    prompt = f"""
You are a professional software project impact analyst.

PREVIOUS REQUIREMENT ANALYSIS:
{json.dumps(previous_analysis)}

UPDATED REQUIREMENT ANALYSIS:
{json.dumps(updated_analysis)}

CLIENT CLARIFICATION ANSWERS:
{json.dumps(answers)}

Your task is to compare the previous and updated
requirements and identify genuine changes in project scope.

IMPORTANT: Distinguish these three situations carefully.

1. NEWLY CONFIRMED INFORMATION:
Information that was previously missing or unclear
and is now simply explained by the client.
Do NOT classify this as a change.

2. NEW FUNCTIONALITY:
A feature or capability that was not included in the
previous project scope but is newly requested by the client.
Classify this as a requirement addition and report its impact.

Example:
Previous scope: User can view products.
New request: Users can search, filter and sort products.
This is a genuine scope expansion.

3. MODIFIED OR EXPANDED REQUIREMENTS:
An existing confirmed feature is changed, replaced,
or enhanced with additional functionality.
Classify this as a requirement change.

Example:
Previous scope: Basic order status tracking.
New request: Real-time GPS tracking.
This is a genuine requirement expansion.

ANALYSIS RULES:

1. Compare previous and updated requirements individually.
2. Check confirmed, unclear, missing, functional and
   non-functional requirements.
3. Identify newly added features, modified features,
   removed features and expanded functionality.
4. Do not miss new functionality just because it was
   introduced through a clarification answer.
5. Do not report simple explanations of existing
   requirements as scope changes.
6. Every reported change must be supported by the
   client's answers and updated analysis.
7. Identify relevant affected project areas.
8. Assign Low, Medium or High impact based on the
   actual scope and complexity of the change.
9. Do not invent technical, budget or timeline changes.
10. Avoid duplicate impacts.
11. If there is no genuine scope change, return an
    empty change_impacts list.

Return ONLY valid JSON in this exact structure:

{{
    "change_impacts": [
        {{
            "requirement_changed": "",
            "affected_areas": [],
            "impact_level": "Low",
            "explanation": "",
            "recommendation": ""
        }}
    ]
}}
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    result = response.text.strip()

    if result.startswith("```"):
        result = result.split("\n", 1)[1]
        result = result.rsplit("```", 1)[0].strip()

    impact_data = json.loads(result)

    if not isinstance(impact_data.get("change_impacts"), list):
        raise ValueError("Invalid change impact response.")

    return impact_data["change_impacts"]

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
    
    # Try Gemini AI clarification first
    if client:
        try:
            ai_updated_analysis = clarify_with_gemini(
                project_request,
                analysis,
                [
                    {
                        "questionId": question_id,
                        "answer": answer
                    }
                    for question_id, answer in updated_answers.items()
                ]
            )

            # Assign unique IDs to remaining questions
            for index, question in enumerate(ai_updated_analysis["questions"]):
                question["id"] = f"ai_clarification_{index}"
            change_impacts = detect_change_impacts(
    analysis,
    ai_updated_analysis,
    [
        {
            "questionId": question_id,
            "answer": answer
        }
        for question_id, answer in updated_answers.items()
    ]
)
            print("SUCCESS: Gemini AI clarification completed!")

            return jsonify({
    "message": "AI clarification completed successfully.",
    "analysis": ai_updated_analysis,
    "readiness_score": calculate_readiness_score(ai_updated_analysis),
    "change_impacts": change_impacts
})
        except Exception as e:
            print("Gemini clarification failed. Using rule-based fallback:", e)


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
    "analysis": updated_analysis,
    "readiness_score": calculate_readiness_score(updated_analysis),
    "change_impacts": []
})

if __name__ == "__main__":
    app.run(debug=True)