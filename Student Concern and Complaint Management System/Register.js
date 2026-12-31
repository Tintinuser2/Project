const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const adminEmail = "admin@campus.edu";
const adminPassword = "admin123";

function getUsers() {
    return JSON.parse(localStorage.getItem("campus_users")) || [];
}

function saveUsers(users) {
    localStorage.setItem("campus_users", JSON.stringify(users));
}

if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const role = document.getElementById("role").value;
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;
        const message = document.getElementById("message");

        if (role === "") {
            message.textContent = "Please select your role.";
            return;
        }

        if (role === "admin") {
            if (email === adminEmail && password === adminPassword) {
                const admin = {
                    id: "admin",
                    name: "Administrator",
                    email: adminEmail,
                    role: "admin"
                };
                localStorage.setItem("campus_session", JSON.stringify(admin));
                window.location.href = "admin.html";
            } else {
                message.textContent = "Incorrect administrator email or password.";
            }
            return;
        }

        if (role === "student") {
            const users = getUsers();
            const student = users.find(function (user) {
                return user.email.toLowerCase() === email &&
                       user.password === password &&
                       user.role === "student";
            });

            if (student) {
                localStorage.setItem("campus_session", JSON.stringify(student));
                window.location.href = "student.html";
            } else {
                message.textContent = "Student account not found. Check your email and password.";
            }
        }
    });
}

if (registerForm) {
    registerForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const message = document.getElementById("message");

        message.style.color = "#c0392b";

        if (!fullName) {
            message.textContent = "Please enter your full name.";
            return;
        }

        if (password.length < 6) {
            message.textContent = "Password must be at least 6 characters long.";
            return;
        }

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            return;
        }

        if (email === adminEmail) {
            message.textContent = "This email is reserved for the administrator.";
            return;
        }

        const users = getUsers();
        const exists = users.some((user) => user.email.toLowerCase() === email);

        if (exists) {
            message.textContent = "An account with this email already exists.";
            return;
        }

        users.push({
            id: "stu_" + Date.now(),
            name: fullName,
            email,
            password,
            role: "student"
        });

        saveUsers(users);

        message.style.color = "#1e8449";
        message.textContent = "Account created! Redirecting to login...";
        registerForm.reset();

        setTimeout(() => {
            window.location.href = "Login.html";
        }, 1200);
    });
}


