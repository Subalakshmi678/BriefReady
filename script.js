import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
    doc,
    setDoc,
    getDoc,
    collection,
    addDoc,
    getDocs,
    updateDoc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
// =====================================
// GLOBAL PROJECT VARIABLES
// =====================================

let currentUserProjects = [];
let currentClarificationProject = null;
// SAVE GUEST PROJECTS
function saveGuestProjects() {
    localStorage.setItem(
        "briefReadyGuestProjects",
        JSON.stringify(currentUserProjects)
    );
}

// LOAD GUEST PROJECTS
function loadGuestProjects() {
    const savedProjects = localStorage.getItem("briefReadyGuestProjects");
    currentUserProjects = savedProjects ? JSON.parse(savedProjects) : [];
}
console.log("Firebase connected successfully!");
console.log("Auth:", auth);
console.log("Database:", db);
// =====================================
// PAGE NAVIGATION
// =====================================
// =====================================
// RESET NEW ANALYSIS FORM
// =====================================


// =====================================
// RESET NEW ANALYSIS FORM
// =====================================

function resetNewAnalysisForm() {
    document.getElementById("projectName").value = "";
    document.getElementById("projectRequest").value = "";
    document.getElementById("analysisStatus").textContent = "";

    // Clear previous analysis results
    [
        "confirmedList",
        "unclearList",
        "missingList",
        "traceabilityList",
        "evidenceList",
        "questionsList",
        "functionalRequirementsList",
        "nonFunctionalRequirementsList",
        "changeImpactList"
    ].forEach(id => {
        document.getElementById(id).innerHTML = "";
    });

    // Reset readiness score
    document.getElementById("readinessScore").textContent = "0/100";
    document.getElementById("readinessMessage").textContent =
        "Complete the requirement analysis to view readiness.";
    document.getElementById("readinessProgressBar").style.width = "0%";

    // Hide previous change impacts
    document.getElementById("changeImpactCard").hidden = true;

    // Clear previous project brief display
    document.getElementById("briefContent").hidden = true;
    document.getElementById("briefEmptyState").hidden = false;

    document.getElementById("resultProjectName").textContent = "";

    // Clear active analysis reference
    currentClarificationProject = null;
}

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageId);
    if (pageId === "new-analysis") {
    resetNewAnalysisForm();
}
    if (!selectedPage) return;

    selectedPage.classList.add("active");

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === pageId);
    });

    const pageNames = {
    dashboard: "Dashboard",
    "new-analysis": "New Analysis",
    "project-brief": "Project Brief",
    history: "Project History",
    "about-us": "About Us",
    "how-it-works": "How It Works",
    "analysis-results": "Analysis Results"
};

    document.getElementById("pageHeading").textContent =
        pageNames[pageId] || "BriefReady";

    document.getElementById("breadcrumbPage").textContent =
        pageNames[pageId] || "BriefReady";

    window.scrollTo(0, 0);
}


// Sidebar navigation
// Top navigation
document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => {

        const pageId = button.dataset.page;

        // Home button
        if (pageId === "welcome") {
            document.querySelector(".app-layout").hidden = true;
            document.getElementById("welcomePage").hidden = false;

            document.querySelectorAll(".nav-link").forEach(link => {
                link.classList.toggle(
                    "active",
                    link.dataset.page === "welcome"
                );
            });

            window.scrollTo(0, 0);
            return;
        }

        // Existing navigation
        document.getElementById("welcomePage").hidden = true;
        document.querySelector(".app-layout").hidden = false;

        showPage(pageId);
    });
});


// Other navigation buttons
document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.go);
    });
});

document.getElementById("headerNewAnalysis")
    .addEventListener("click", () => {
        showPage("new-analysis");
    });


// =====================================
// DISPLAY AI RESULTS
// =====================================


function displayItems(elementId, items) {
    const list = document.getElementById(elementId);
    list.innerHTML = "";

    if (!Array.isArray(items) || items.length === 0) {
        const item = document.createElement("li");
        item.textContent = "No details identified.";
        list.appendChild(item);
        return;
    }

    items.forEach(text => {
        const item = document.createElement("li");
        item.textContent = text;
        list.appendChild(item);
    });
}


// =====================================
// REQUIREMENT TRACEABILITY SYSTEM
// =====================================

function displayRequirementTraceability(analysis) {

    const container = document.getElementById("traceabilityList");
    container.innerHTML = "";

    if (!Array.isArray(analysis.evidence) || analysis.evidence.length === 0) {
        container.textContent = "No requirement traceability information available.";
        return;
    }

    analysis.evidence.forEach((item, index) => {

        const card = document.createElement("div");
        card.className = "traceability-item";

        const heading = document.createElement("h4");
        heading.textContent = `REQ-${String(index + 1).padStart(3, "0")}`;

        const status = document.createElement("p");
        status.textContent = `Classification: ${item.status || "Not specified"}`;

        const evidence = document.createElement("p");
        evidence.textContent = `Original Client Statement: "${item.evidence || "Evidence unavailable"}"`;

        const reason = document.createElement("p");
        reason.textContent = `Explanation: ${item.reason || "Explanation unavailable"}`;

        card.append(heading, status, evidence, reason);
        container.appendChild(card);
    });
}

function displayAnalysis(analysis) {
    displayItems("confirmedList", analysis.confirmed);
    displayItems("unclearList", analysis.unclear);
    displayItems("missingList", analysis.missing);
    displayRequirementTraceability(analysis);
   // Display interactive client clarification questions
const questionsList = document.getElementById("questionsList");
questionsList.innerHTML = "";

analysis.questions.forEach((question, index) => {
    const li = document.createElement("li");

    const questionText = document.createElement("p");
   questionText.textContent = question.text;

    const answerInput = document.createElement("textarea");
    answerInput.placeholder = "Enter your answer here...";
    answerInput.className = "client-answer";
    answerInput.dataset.questionId = question.id;

    li.append(questionText, answerInput);
    questionsList.appendChild(li);
});

    // Display evidence-based analysis
    const evidenceContainer = document.getElementById("evidenceList");
    evidenceContainer.innerHTML = "";

    if (!Array.isArray(analysis.evidence) || analysis.evidence.length === 0) {
        evidenceContainer.textContent = "No evidence details available.";
    } else {
        analysis.evidence.forEach(item => {
            const card = document.createElement("div");
            card.className = "evidence-item";

            const evidence = document.createElement("p");
            evidence.textContent = `Evidence: "${item.evidence}"`;

            const status = document.createElement("p");
            status.textContent = `Status: ${item.status}`;

            const reason = document.createElement("p");
            reason.textContent = `Reason: ${item.reason}`;

            card.append(evidence, status, reason);
            evidenceContainer.appendChild(card);
        });
    }

    // Display functional requirements
    displayItems(
        "functionalRequirementsList",
        analysis.functional_requirements
    );

    // Display non-functional requirements
    displayItems(
        "nonFunctionalRequirementsList",
        analysis.non_functional_requirements
    );
}
// =====================================
// PROJECT READINESS SCORE
// =====================================

function displayReadinessScore(score) {

    const scoreElement = document.getElementById("readinessScore");
    const messageElement = document.getElementById("readinessMessage");
    const progressBar = document.getElementById("readinessProgressBar");

    const readinessScore = Math.max(0, Math.min(100, Number(score) || 0));

    scoreElement.textContent = readinessScore + "/100";
    progressBar.style.width = readinessScore + "%";

    if (readinessScore >= 80) {
        messageElement.textContent = "Requirements are clearly defined. A few details may still need review.";
    } else if (readinessScore >= 50) {
        messageElement.textContent = "Some requirements need clarification before moving forward.";
    } else {
        messageElement.textContent = "More requirement details are needed to define the project clearly.";
    }
}
// =====================================
// CHANGE IMPACT DETECTION
// =====================================

function displayChangeImpacts(impacts) {

    const card = document.getElementById("changeImpactCard");
    const container = document.getElementById("changeImpactList");

    container.innerHTML = "";

    card.hidden = false;

    if (!Array.isArray(impacts) || impacts.length === 0) {

        const message = document.createElement("p");
        message.textContent =
            "No significant project impacts identified from these answers.";

        container.appendChild(message);
        return;
    }

    impacts.forEach((item, index) => {

        const impactCard = document.createElement("div");
        impactCard.className = "impact-item";

        const heading = document.createElement("h4");
        heading.textContent = `Change ${index + 1}: ${item.requirement_changed || "Requirement update"}`;

        const level = document.createElement("p");
        level.textContent = `Impact Level: ${item.impact_level || "Not specified"}`;

        const areas = document.createElement("p");
        areas.textContent = `Affected Areas: ${
            Array.isArray(item.affected_areas)
                ? item.affected_areas.join(", ")
                : "Not specified"
        }`;

        const explanation = document.createElement("p");
        explanation.textContent = `Explanation: ${item.explanation || "Not available"}`;

        const recommendation = document.createElement("p");
        recommendation.textContent = `Recommendation: ${item.recommendation || "Not available"}`;

        impactCard.append(
            heading,
            level,
            areas,
            explanation,
            recommendation
        );

        container.appendChild(impactCard);
    });
}
// MERGE OLD AND NEW CHANGE IMPACTS
function mergeChangeImpacts(previousImpacts, newImpacts) {

    const combined = [
        ...(Array.isArray(previousImpacts) ? previousImpacts : []),
        ...(Array.isArray(newImpacts) ? newImpacts : [])
    ];

    const uniqueImpacts = new Map();

    combined.forEach(item => {

        const key = [
            item.requirement_changed || "",
            item.explanation || ""
        ].join("|").toLowerCase();

        uniqueImpacts.set(key, item);
    });

    return Array.from(uniqueImpacts.values());
}
// DISPLAY PROJECT BRIEF
function displayProjectBrief(project) {
    document.getElementById("briefEmptyState").hidden = true;
document.getElementById("briefContent").hidden = false;

    document.getElementById("briefProjectName").textContent =
        project.name;

    document.getElementById("briefOverview").textContent =
        project.request;

    displayItems("briefConfirmed", project.analysis.confirmed);
    displayItems("briefUnclear", project.analysis.unclear);
    displayItems("briefMissing", project.analysis.missing);
    displayItems(
    "briefQuestions",
    project.analysis.questions.map(question => question.text)
);
// Display functional requirements
displayItems(
    "briefFunctionalRequirements",
    project.analysis.functional_requirements
);

// Display non-functional requirements
displayItems(
    "briefNonFunctionalRequirements",
    project.analysis.non_functional_requirements
);
// Display evidence-based analysis in Project Brief
const briefEvidenceContainer = document.getElementById("briefEvidence");

briefEvidenceContainer.innerHTML = "";

if (
    !Array.isArray(project.analysis.evidence) ||
    project.analysis.evidence.length === 0
) {
    briefEvidenceContainer.textContent = "No evidence details available.";
} else {
    project.analysis.evidence.forEach(item => {
        const card = document.createElement("div");
        card.className = "evidence-item";

        const evidence = document.createElement("p");
        evidence.textContent = `Evidence: "${item.evidence}"`;

        const status = document.createElement("p");
        status.textContent = `Status: ${item.status}`;

        const reason = document.createElement("p");
        reason.textContent = `Reason: ${item.reason}`;

        card.append(evidence, status, reason);
        briefEvidenceContainer.appendChild(card);
    });
}
    const deliverablesList = document.getElementById("briefDeliverables");

deliverablesList.innerHTML = "";

project.analysis.confirmed.forEach(item => {
    const li = document.createElement("li");
    li.textContent = "Confirm implementation: " + item;
    deliverablesList.appendChild(li);
});

        // Display confirmed project timeline
    const timelineDecision = project.analysis.confirmed.find(
        item => item.startsWith("Client decision:") &&
                item.toLowerCase().includes("day")
    );

    document.getElementById("briefTimeline").textContent =
        timelineDecision
            ? timelineDecision.replace("Client decision: ", "")
            : "To be confirmed";

    // Budget will be updated separately
    // Display confirmed project budget
const budgetDecision = project.analysis.confirmed.find(
    item => item.startsWith("Client decision:") &&
            (item.toLowerCase().includes("budget") ||
             item.includes("₹") ||
             item.includes("$") ||
             item.toLowerCase().includes("rupees"))
);

document.getElementById("briefBudget").textContent =
    budgetDecision
        ? budgetDecision.replace("Client decision: ", "")
        : "To be confirmed";
    
}

// DOWNLOAD PROJECT BRIEF

document.getElementById("downloadBriefBtn")
    .addEventListener("click", function () {

        function getListItems(id) {
            return [...document.getElementById(id).querySelectorAll("li")]
                .map(item => `<li>${escapeHTML(item.textContent)}</li>`)
                .join("");
        }

        function escapeHTML(value) {
            return String(value).replace(/[&<>"']/g, char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[char]);
        }

        function getText(id) {
            return escapeHTML(
                document.getElementById(id).textContent.trim()
            );
        }

        const projectName = getText("briefProjectName");
        const generatedDate = new Date().toLocaleDateString("en-IN");
        const impacts = currentClarificationProject?.changeImpacts;

let changeImpactContent = "";

if (!Array.isArray(impacts)) {

    changeImpactContent = "<p>Change impacts have not yet been assessed.</p>";

} else if (impacts.length === 0) {

    changeImpactContent = "<p>No significant project impacts identified from these answers.</p>";

} else {

    changeImpactContent = impacts.map(item => `
        <div>
            <p><strong>Requirement Changed:</strong> ${escapeHTML(item.requirement_changed || "Not specified")}</p>

            <p><strong>Impact Level:</strong> ${escapeHTML(item.impact_level || "Not specified")}</p>

            <p><strong>Affected Areas:</strong> ${escapeHTML(
                Array.isArray(item.affected_areas)
                    ? item.affected_areas.join(", ")
                    : "Not specified"
            )}</p>

            <p><strong>Explanation:</strong> ${escapeHTML(item.explanation || "Not available")}</p>

            <p><strong>Recommendation:</strong> ${escapeHTML(item.recommendation || "Not available")}</p>
        </div>
    `).join("");

    changeImpactContent += `
        <p><em>Note: These are AI-generated impact assessments and should be reviewed before making project decisions.</em></p>
    `;
}
       

        
const sections = [
    ["Generated Date", `<p>${generatedDate}</p>`],

    ["Project Overview", `<p>${getText("briefOverview")}</p>`],

    ["Functional Requirements", `<ul>${getListItems("briefFunctionalRequirements")}</ul>`],

    ["Non-Functional Requirements", `<ul>${getListItems("briefNonFunctionalRequirements")}</ul>`],

    ["Evidence-Based Requirement Analysis", `
        ${[...document.getElementById("briefEvidence").querySelectorAll(".evidence-item")]
            .map(item =>
                "<div>" +
                "<p><strong>Evidence:</strong> " + escapeHTML(item.children[0].textContent) + "</p>" +
                "<p><strong>Status:</strong> " + escapeHTML(item.children[1].textContent) + "</p>" +
                "<p><strong>Reason:</strong> " + escapeHTML(item.children[2].textContent) + "</p>" +
                "</div>"
            ).join("")}
    `],

    ["Change Impact Detection", changeImpactContent],

    ["Confirmed Project Scope", `<ul>${getListItems("briefConfirmed")}</ul>`],

    ["Unclear Requirements", `<ul>${getListItems("briefUnclear")}</ul>`],

    ["Missing Decisions", `<ul>${getListItems("briefMissing")}</ul>`],

    ["Deliverables", `<ul>${getListItems("briefDeliverables")}</ul>`],

    ["Timeline", `<p>${getText("briefTimeline")}</p>`],

    ["Budget", `<p>${getText("briefBudget")}</p>`],

    ["Questions for the Client", `<ul>${getListItems("briefQuestions")}</ul>`]
];


        const printWindow = window.open("", "_blank");

        if (!printWindow) {
            alert("Please allow pop-ups to download your project brief.");
            return;
        }

        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>BriefReady-Project-Brief</title>
                <style>
                    @page {
                        size: A4;
                        margin: 18mm;
                    }

                    * {
                        box-sizing: border-box;
                    }

                    body {
                        font-family: Arial, sans-serif;
                        color: #29243a;
                        margin: 0;
                        background: #ffffff;
                        line-height: 1.6;
                    }

                    .header {
                        background: #34205f;
                        color: white;
                        padding: 35px;
                        border-radius: 12px;
                        margin-bottom: 28px;
                    }

                    .brand {
                        font-size: 25px;
                        font-weight: bold;
                        margin-bottom: 22px;
                    }

                    .header h1 {
                        font-size: 27px;
                        margin: 0;
                    }

                    .header p {
                        color: #e4dafa;
                        font-size: 12px;
                        letter-spacing: 2px;
                    }

                    .project-name {
                        color: #7045c5;
                        font-size: 21px;
                        margin: 25px 0;
                    }

                    .section {
                        border: 1px solid #e8e2f2;
                        border-radius: 10px;
                        padding: 18px 22px;
                        margin-bottom: 18px;
                        page-break-inside: avoid;
                    }

                    .section h2 {
                        color: #56339e;
                        font-size: 16px;
                        border-bottom: 2px solid #eee8f8;
                        padding-bottom: 9px;
                        margin-top: 0;
                    }

                    .section p,
                    .section li {
                        font-size: 13px;
                        color: #514b60;
                    }

                    .section ul {
                        padding-left: 20px;
                    }

                    .section li {
                        margin-bottom: 8px;
                    }

                    .footer {
                        text-align: center;
                        color: #888;
                        font-size: 11px;
                        margin-top: 30px;
                        border-top: 1px solid #eee;
                        padding-top: 15px;
                    }

                    @media print {
                        body {
                            print-color-adjust: exact;
                            -webkit-print-color-adjust: exact;
                        }
                    }
                </style>
            </head>

            <body>
                <div class="header">
                    <div class="brand">BriefReady</div>
                    <h1>PROJECT BRIEF</h1>
                    <p>PROFESSIONAL PROJECT DOCUMENTATION</p>
                </div>

                <div class="project-name">
    <strong>Project Name:</strong>
    <span>${projectName}</span>
</div>

                ${sections.map(([heading, content]) => `
                    <div class="section">
                        <h2>${heading}</h2>
                        ${content}
                    </div>
                `).join("")}

                <div class="footer">
                    Generated by BriefReady | Project Documentation
                </div>
            </body>
            </html>
        `);

        printWindow.onload = function () {
    printWindow.focus();

    printWindow.print();

    // Return to the original BriefReady dashboard
    window.focus();
    showPage("dashboard");

    // Close the PDF preview window
    printWindow.close();
};

printWindow.document.close();
    });

// =====================================

// SUBMIT PROJECT REQUEST TO AI
// =====================================
async function analyzeRequest() {
    const projectName =
        document.getElementById("projectName").value.trim();

    const projectRequest =
        document.getElementById("projectRequest").value.trim();

    const button = document.getElementById("analyzeBtn");
    const status = document.getElementById("analysisStatus");

    if (!projectName) {
        status.textContent = "Please enter your project name.";
        return;
    }

    if (!projectRequest) {
        status.textContent = "Please enter the client's project request.";
        return;
    }

    button.disabled = true;
    button.textContent = "Analysing request...";
    status.textContent = "Please wait. Analysing your request...";

    try {
        const response = await fetch("https://briefready-hu0t.onrender.com/analyze", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                project_request: projectRequest
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Analysis failed.");
        }

        // Convert AI response into a JavaScript object
        const analysis = JSON.parse(result.analysis);

        const user = auth.currentUser;

        const newProject = {
            id: Date.now(),
            name: projectName,
            request: projectRequest,
            analysis: analysis,
            submittedAt: new Date().toLocaleString()
        };

        currentClarificationProject = newProject;

        // Save to Firestore only when logged in
        if (user) {
            const projectRef = await addDoc(
                collection(db, "users", user.uid, "projects"),
                newProject
            );

            newProject.firestoreId = projectRef.id;
        }

        // Keep project available during current session
        currentUserProjects.unshift(newProject);

        // Save projects for guest users
        if (!user) {
            saveGuestProjects();
        }

        updateDashboard();
        displayHistory();

        // Display analysis results
        document.getElementById("resultProjectName").textContent =
            "Project: " + projectName;

        displayAnalysis(analysis);
        displayProjectBrief(newProject);
        displayChangeImpacts(newProject.changeImpacts || []);

        status.textContent = "Analysis completed successfully!";

        showPage("analysis-results");

    } catch (error) {
        console.error("Analysis error:", error);
        status.textContent = error.message || "Analysis failed. Please try again.";

    } finally {
        button.disabled = false;
        button.textContent = "Analyze Request";
    }
}

// Connect Analyze Button
document.getElementById("analyzeBtn")
    .addEventListener("click", analyzeRequest);
// =====================================
// DASHBOARD
// =====================================

function updateDashboard() {
    document.getElementById("totalAnalyses").textContent =
        currentUserProjects.filter(project => project.analysis).length;

    document.getElementById("savedProjects").textContent =
        currentUserProjects.length;

    document.getElementById("pendingReviews").textContent =
        currentUserProjects.filter(project =>
            project.analysis &&
            (
                project.analysis.unclear.length > 0 ||
                project.analysis.missing.length > 0
            )
        ).length;
}


// =====================================
// PROJECT HISTORY
// =====================================

function displayHistory() {
    const historyList = document.getElementById("historyList");
    historyList.innerHTML = "";

    if (currentUserProjects.length === 0) {
        historyList.innerHTML = `
            <div class="empty-icon">◷</div>
            <h3>No analysis history</h3>
            <p>Your saved analyses will appear here.</p>
        `;
        return;
    }

    currentUserProjects.forEach(project => {
        const item = document.createElement("div");
        item.className = "history-item";

        const heading = document.createElement("h3");
        heading.textContent = project.name;

        const date = document.createElement("p");
        date.textContent = project.submittedAt;

        const request = document.createElement("p");
        request.textContent = project.request;

        item.append(heading, date, request);
        item.style.cursor = "pointer";

        // Open selected project when clicked
        item.addEventListener("click", () => {
            currentClarificationProject = project;

            document.getElementById("resultProjectName").textContent =
                "Project: " + project.name;

            displayAnalysis(project.analysis);
            displayProjectBrief(project);
            displayChangeImpacts(project.changeImpacts || []);

            showPage("analysis-results");
        });

        historyList.appendChild(item);
    });
}


// =====================================
// Initial page setup

updateDashboard();
displayHistory();
// Welcome page - Get Started button

document.getElementById("getStartedBtn")
    .addEventListener("click", function () {

        document.getElementById("welcomePage").hidden = true;

        document.querySelector(".app-layout").hidden = false;

        showPage("dashboard");
    });

// Open Signup Modal
document.getElementById("signupBtn").addEventListener("click", () => {
    document.getElementById("signupModal").hidden = false;
});

// Close Signup Modal
document.getElementById("closeSignup").addEventListener("click", () => {
    document.getElementById("signupModal").hidden = true;
});

// Close when clicking outside the form
document.getElementById("signupModal").addEventListener("click", (event) => {
    if (event.target.id === "signupModal") {
        event.target.hidden = true;
    }
});

// Open Login Modal
document.getElementById("loginBtn").addEventListener("click", () => {
    document.getElementById("loginModal").hidden = false;
});

// Close Login Modal
document.getElementById("closeLogin").addEventListener("click", () => {
    document.getElementById("loginModal").hidden = true;
});

// Close when clicking outside the form
document.getElementById("loginModal").addEventListener("click", (event) => {
    if (event.target.id === "loginModal") {
        event.target.hidden = true;
    }
});

// Firebase Login
document.getElementById("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;
    const message = document.getElementById("loginMessage");

    try {
        await signInWithEmailAndPassword(auth, email, password);

        message.textContent = "Login successful!";
        message.style.color = "green";

        document.getElementById("loginModal").hidden = true;
        document.getElementById("welcomePage").hidden = true;
        document.querySelector(".app-layout").hidden = false;

        showPage("dashboard");

    } catch (error) {
        message.textContent = "Login failed: " + error.message;
        message.style.color = "red";
    }
});

// Create Logout Button
const logoutButton = document.createElement("button");

logoutButton.id = "logoutBtn";
logoutButton.textContent = "Logout";

logoutButton.style.cssText = `
    position: fixed;
    top: 20px;
    right: 25px;
    z-index: 10000;
    padding: 10px 20px;
    background: #7045c5;
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    display: none;
`;

document.body.appendChild(logoutButton);

// Firebase Logout
logoutButton.addEventListener("click", async () => {
    try {
        await signOut(auth);

        document.querySelector(".app-layout").hidden = true;
        document.getElementById("welcomePage").hidden = false;

        showPage("dashboard");

        document.getElementById("loginEmail").value = "";
        document.getElementById("loginPassword").value = "";

    } catch (error) {
        alert("Logout failed: " + error.message);
    }
});


async function loadUserProjects(user) {
    try {
        const projectsRef = collection(
            db,
            "users",
            user.uid,
            "projects"
        );

        const snapshot = await getDocs(projectsRef);

        const clearTime = Number(
            localStorage.getItem(`briefReadyHistoryCleared_${user.uid}`)
        ) || 0;

        currentUserProjects = snapshot.docs
            .map(docSnap => ({
                ...docSnap.data(),
                firestoreId: docSnap.id
            }))
            .filter(project => Number(project.id) > clearTime);

        updateDashboard();
        displayHistory();

    } catch (error) {
        console.error("Error loading projects:", error);
        alert("Unable to load your project history.");
    }
}


// Check Firebase Login Session
onAuthStateChanged(auth, async (user) => {

    const welcomePage = document.getElementById("welcomePage");
    const appLayout = document.querySelector(".app-layout");
    const logoutButton = document.getElementById("logoutBtn");

   if (user) {
    welcomePage.hidden = true;
    appLayout.hidden = false;

    logoutButton.style.display = "block";

    await loadUserProjects(user);

    showPage("dashboard");

} else {
    welcomePage.hidden = false;
    appLayout.hidden = true;

    logoutButton.style.display = "none";

   loadGuestProjects();
    updateDashboard();
    displayHistory();
}
});

document.getElementById("signupForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const message = document.getElementById("signupMessage");

    if (password !== confirmPassword) {
        message.textContent = "Passwords do not match!";
        message.style.color = "red";
        return;
    }

    try {
        const userCredential = await createUserWithEmailAndPassword(
            auth, email, password
        );

        await setDoc(doc(db, "users", userCredential.user.uid), {
            name: name,
            email: email,
            createdAt: new Date().toISOString()
        });

        message.textContent = "Account created successfully!";
        message.style.color = "green";

        document.getElementById("signupForm").reset();
        document.getElementById("signupModal").hidden = true;

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    }
});
// SUBMIT CLIENT CLARIFICATION ANSWERS
// SUBMIT CLIENT CLARIFICATION ANSWERS
document.getElementById("submitAnswersBtn")
    .addEventListener("click", async function () {

        const answerInputs = document.querySelectorAll(".client-answer");

        const answers = [];

        answerInputs.forEach((input) => {
    answers.push({
        questionId: input.dataset.questionId,
        answer: input.value.trim()
    });
});

        const hasAnswers = answers.some(item => item.answer !== "");

        if (!hasAnswers) {
            alert("Please enter at least one answer.");
            return;
        }

        const button = document.getElementById("submitAnswersBtn");

        button.disabled = true;
        button.textContent = "Submitting...";

        try {
            const response = await fetch("https://briefready-hu0t.onrender.com/clarify", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
    answers: answers,
    project_request: currentClarificationProject.request,
    analysis: currentClarificationProject.analysis
})
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Submission failed.");
            }

            console.log("Backend Response:", result);

// Get previous change impacts
const previousImpacts =
    currentClarificationProject.changeImpacts || [];

// Get newly detected change impacts
const newImpacts = Array.isArray(result.change_impacts)
    ? result.change_impacts
    : [];

// Merge old and new impacts
const allImpacts = mergeChangeImpacts(
    previousImpacts,
    newImpacts
);

// Update current project
currentClarificationProject.analysis = result.analysis;
currentClarificationProject.changeImpacts = allImpacts;

// Update project history
const projectIndex = currentUserProjects.findIndex(
    project => project.id === currentClarificationProject.id
);

if (projectIndex !== -1) {
    currentUserProjects[projectIndex].analysis = result.analysis;
    currentUserProjects[projectIndex].changeImpacts = allImpacts;
}

// Save updated project in Firestore
const user = auth.currentUser;

if (user && currentClarificationProject.firestoreId) {

    const projectRef = doc(
        db,
        "users",
        user.uid,
        "projects",
        currentClarificationProject.firestoreId
    );

    await updateDoc(projectRef, {
        analysis: result.analysis,
        changeImpacts: allImpacts
    });
}

// Save guest project history
if (!user) {
    saveGuestProjects();
}

// Refresh displayed results
displayAnalysis(result.analysis);
displayReadinessScore(result.readiness_score);
displayChangeImpacts(allImpacts);
displayProjectBrief(currentClarificationProject);

updateDashboard();
displayHistory();
// Refresh displayed results
displayAnalysis(result.analysis);
displayReadinessScore(result.readiness_score);
displayChangeImpacts(allImpacts);
displayProjectBrief(currentClarificationProject);

updateDashboard();
displayHistory();
// Show success message
alert("Project requirements updated successfully!");

            alert("Client answers submitted successfully!");

        } catch (error) {
            alert("Error: " + error.message);

        } finally {
            button.disabled = false;
            button.textContent = "Submit Answers";
        }
    });

// =====================================
// CLEAR PROJECT HISTORY
// =====================================

document.getElementById("clearHistoryBtn")
    .addEventListener("click", function () {

        const confirmClear = confirm(
            "Are you sure you want to clear all project history from this website?"
        );

        if (!confirmClear) {
            return;
        }

        const user = auth.currentUser;

        // Clear guest history
        localStorage.removeItem("briefReadyGuestProjects");

        // Clear current user's visible history
        if (user) {
            localStorage.setItem(
                `briefReadyHistoryCleared_${user.uid}`,
                Date.now().toString()
            );
        }

        // Clear displayed project history
        currentUserProjects = [];

        // Clear active project reference
        currentClarificationProject = null;

        // Refresh dashboard and history display
        updateDashboard();
        displayHistory();

        alert("Project history cleared successfully!");
    });
