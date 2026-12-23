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
    getDocs
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

console.log("Firebase connected successfully!");
console.log("Auth:", auth);
console.log("Database:", db);
// =====================================
// PAGE NAVIGATION
// =====================================

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageId);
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


function displayAnalysis(analysis) {
    displayItems("confirmedList", analysis.confirmed);
    displayItems("unclearList", analysis.unclear);
    displayItems("missingList", analysis.missing);
    displayItems("questionsList", analysis.questions);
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
    displayItems("briefQuestions", project.analysis.questions);

    const deliverablesList = document.getElementById("briefDeliverables");

deliverablesList.innerHTML = "";

project.analysis.confirmed.forEach(item => {
    const li = document.createElement("li");
    li.textContent = "Confirm implementation: " + item;
    deliverablesList.appendChild(li);
});

    document.getElementById("briefTimeline").textContent =
        "To be confirmed";

    document.getElementById("briefBudget").textContent =
        "To be confirmed";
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

        const sections = [
            ["Project Overview", `<p>${getText("briefOverview")}</p>`],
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
        const response = await fetch("https://briefready-backend-4z7v.onrender.com/analyze", {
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

        // Convert AI response text into a JavaScript object.
        let analysis = JSON.parse(result.analysis);

       const user = auth.currentUser;

if (!user) {
    throw new Error("Please login to save your project.");
}

const newProject = {
    id: Date.now(),
    name: projectName,
    request: projectRequest,
    analysis: analysis,
    submittedAt: new Date().toLocaleString()
};

// Save project under the logged-in user's UID

const projectRef = await addDoc(
    collection(db, "users", user.uid, "projects"),
    newProject
);

newProject.firestoreId = projectRef.id;

currentUserProjects.unshift(newProject);

updateDashboard();
displayHistory();


        document.getElementById("resultProjectName").textContent =
            "Project: " + projectName;

        displayAnalysis(analysis);
        displayProjectBrief(newProject);
        updateDashboard();
        displayHistory();

        status.textContent = "Rule-based analysis completed successfully!";
        showPage("analysis-results");

    } catch (error) {
        status.textContent = "Error: " + error.message;
    } finally {
        button.disabled = false;
        button.textContent = "Analyse Requirements →";
    }
}


// Connect the button to the function
document.getElementById("analyzeBtn")
    .addEventListener("click", analyzeRequest);

let currentUserProjects = [];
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
        historyList.appendChild(item);
    });
}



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

        currentUserProjects = snapshot.docs.map(docSnap => ({
            ...docSnap.data(),
            firestoreId: docSnap.id
        }));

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

    currentUserProjects = [];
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

