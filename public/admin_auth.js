// /admin_auth.js
// This script is specifically for admin_login.html

import { auth, db, signInWithEmailAndPassword, onAuthStateChanged, signOut, doc, getDoc } from './firebase_init.js';

document.addEventListener('DOMContentLoaded', () => {
    // Corrected target ID: 'adminLoginMessage' as per admin_login.html
    const adminLoginForm = document.getElementById('adminLoginForm');
    const adminEmailInput = document.getElementById('adminEmail');
    const adminPasswordInput = document.getElementById('adminPassword');
    const adminLoginMessage = document.getElementById('adminLoginMessage'); // Corrected ID

    // Auto-redirect admin if already logged in (prevents landing on login page if authenticated)
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            try {
                const userDocRef = doc(db, 'users', user.uid);
                const userDoc = await getDoc(userDocRef);

                if (userDoc.exists() && userDoc.data().role === 'admin') {
                    window.location.href = 'admin.html'; // Redirect to admin portal
                } else {
                    // If a non-admin user is somehow authenticated here, sign them out
                    await signOut(auth);
                    adminLoginMessage.textContent = 'Access denied. You are not an administrator.';
                    adminLoginMessage.classList.add('error');
                    adminLoginMessage.style.display = 'block'; // Ensure it's visible
                }
            } catch (error) {
                console.error("Error checking role on admin_login page:", error);
                // Optionally show error but don't force logout or redirect if just checking
                adminLoginMessage.textContent = 'Error checking user role. Please try again.';
                adminLoginMessage.classList.add('error');
                adminLoginMessage.style.display = 'block'; // Ensure it's visible
                await signOut(auth); // Sign out on error to prevent inconsistent state
            }
        }
    });

    // Attach event listener to the form's submit event
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', async (e) => {
            e.preventDefault(); // Prevent default form submission

            const email = adminEmailInput.value.trim();
            const password = adminPasswordInput.value.trim();

            adminLoginMessage.textContent = ''; // Clear previous messages
            adminLoginMessage.classList.remove('success', 'error'); // Remove previous classes
            adminLoginMessage.style.display = 'none'; // Hide by default

            if (!email || !password) {
                adminLoginMessage.textContent = 'Please enter both email and password.';
                adminLoginMessage.classList.add('error');
                adminLoginMessage.style.display = 'block';
                return;
            }

            try {
                const userCredential = await signInWithEmailAndPassword(auth, email, password);
                const user = userCredential.user;

                // Check Firestore user role
                const userDocRef = doc(db, 'users', user.uid);
                const userDoc = await getDoc(userDocRef);

                if (userDoc.exists() && userDoc.data().role === 'admin') {
                    adminLoginMessage.textContent = 'Admin login successful! Redirecting...';
                    adminLoginMessage.classList.add('success');
                    adminLoginMessage.style.display = 'block';
                    setTimeout(() => {
                        window.location.href = 'admin.html'; // Redirect to the admin dashboard
                    }, 1500); // Give user a moment to see success message
                } else {
                    adminLoginMessage.textContent = 'Access denied. You do not have administrator privileges.';
                    adminLoginMessage.classList.add('error');
                    adminLoginMessage.style.display = 'block';
                    await signOut(auth); // Sign out if not an admin
                }
            } catch (error) {
                console.error("Admin Login error:", error);
                let message = "An error occurred during login. Please try again.";
                if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
                    message = 'Invalid email or password.';
                } else if (error.code === 'auth/network-request-failed') {
                    message = 'Network error. Please check your internet connection.';
                } else if (error.code === 'auth/too-many-requests') {
                    message = 'Too many login attempts. Please try again later.';
                } else if (error.code === 'auth/invalid-email') {
                    message = 'The email address format is invalid.';
                }
                adminLoginMessage.textContent = message;
                adminLoginMessage.classList.add('error');
                adminLoginMessage.style.display = 'block';
            }
        });
    }
});
