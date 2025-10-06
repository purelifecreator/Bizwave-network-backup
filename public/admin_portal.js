// admin_portal.js (in your public/ directory)

import { auth, db, storage, onAuthStateChanged, signOut, collection, doc, getDoc, query, where, orderBy, onSnapshot, getDocs, limit, addDoc, updateDoc, deleteDoc, storageRef, deleteObject } from './firebase_init.js';

document.addEventListener('DOMContentLoaded', () => {
    // console.log("admin_portal.js loaded and DOMContentLoaded."); // For debugging

    const adminContentWrapper = document.getElementById('adminContentWrapper');
    const preloader = document.getElementById('preloader');
    const noAccessMessage = document.getElementById('noAccessMessage');
    const logoutButton = document.getElementById('logoutButton');
    const navLinks = document.querySelectorAll('.admin-sidebar nav a');
    const allContentSections = document.querySelectorAll('.content-section');
    const currentSectionTitle = document.getElementById('currentSectionTitle');
    const adminWelcomeName = document.getElementById('adminWelcomeName');

    // --- Helper Functions ---
    function showContentSection(sectionId) {
        allContentSections.forEach(section => {
            section.style.display = 'none';
        });
        const targetSection = document.getElementById(`${sectionId}-section`);
        if (targetSection) {
            targetSection.style.display = 'block';
            currentSectionTitle.textContent = navLinks.find(link => link.dataset.section === sectionId).textContent;
        }
    }

    function showAdminDashboard() {
        preloader.style.display = 'none';
        adminContentWrapper.style.display = 'flex'; // Or 'block', depending on your main layout
        noAccessMessage.style.display = 'none';
        showContentSection('dashboard'); // Default to dashboard
    }

    function showAccessDeniedAndRedirect() {
        preloader.style.display = 'none';
        adminContentWrapper.style.display = 'none';
        noAccessMessage.style.display = 'block';
        console.error("Access Denied: User is not an admin or an error occurred.");
        // Delay redirection to allow user to read the message
        setTimeout(() => {
            window.location.href = 'admin_login.html';
        }, 3000); // Redirect after 3 seconds
    }

    // --- Firebase Authentication State Listener (Centralized for admin.html) ---
    onAuthStateChanged(auth, async (user) => {
        // console.log("onAuthStateChanged triggered."); // For debugging
        if (user) {
            // console.log("User IS logged in: " + user.uid); // For debugging
            try {
                const userDocRef = doc(db, 'users', user.uid);
                // console.log("Attempting to fetch user doc from Firestore for UID: " + user.uid); // For debugging
                const userDocSnap = await getDoc(userDocRef);

                if (userDocSnap.exists()) {
                    // console.log("User document EXISTS in Firestore."); // For debugging
                    const userRole = userDocSnap.data().role;
                    // console.log("User role found: " + userRole); // For debugging

                    if (userRole === 'admin') {
                        // console.log("Role is 'admin'! Showing dashboard."); // For debugging
                        const userName = userDocSnap.data().pageName || user.displayName || user.email.split('@')[0] || "Admin";
                        adminWelcomeName.textContent = userName;

                        showAdminDashboard(); // This function hides preloader and shows content

                        // Load initial dashboard stats and default content
                        loadDashboardStats();
                        loadUsers();
                        loadContent();
                        loadKycApplications();
                        loadMarketplaceListings(); // Load pending marketplace listings

                        // Set dashboard link as active initially
                        navLinks.forEach(link => {
                            if (link.dataset.section === 'dashboard') {
                                link.classList.add('active');
                            } else {
                                link.classList.remove('active');
                            }
                        });

                    } else {
                        // User is signed in but NOT an admin
                        // console.log("User is NOT an admin. Redirecting."); // For debugging
                        showAccessDeniedAndRedirect();
                    }
                } else {
                    // User document does not exist in Firestore
                    // console.log("User document DOES NOT exist in Firestore for this UID. Redirecting."); // For debugging
                    showAccessDeniedAndRedirect();
                }
            } catch (error) {
                console.error("ERROR during user role check:", error);
                showAccessDeniedAndRedirect();
            }
        } else {
            // No user is signed in
            // console.log("No user signed in (user is null). Redirecting."); // For debugging
            showAccessDeniedAndRedirect();
        }
    });

    // --- Event Listeners for Sidebar Navigation ---
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navLinks.forEach(nav => nav.classList.remove('active'));
            link.classList.add('active');
            const sectionId = link.dataset.section;
            showContentSection(sectionId);

            // Load data specifically when a section is visited
            switch (sectionId) {
                case 'dashboard':
                    loadDashboardStats();
                    break;
                case 'user-management':
                    loadUsers();
                    break;
                case 'content-management':
                    loadContent();
                    break;
                case 'marketplace-p2p':
                    loadMarketplaceListings(); // Load marketplace approvals
                    // loadP2PTransactions(); // To be implemented
                    break;
                case 'kyc-management':
                    loadKycApplications();
                    break;
                case 'financial-management':
                    loadTransactions(); // To be implemented
                    // loadWithdrawalRequests(); // To be implemented
                    break;
                case 'platform-settings':
                    loadPlatformSettings();
                    break;
                // Other sections might not need data loaded on every click if static or handled differently
            }
        });
    });

    // --- Logout Functionality ---
    if (logoutButton) {
        logoutButton.addEventListener('click', async () => {
            try {
                await signOut(auth);
                window.location.href = 'admin_login.html'; // Redirect to login page after logout
            } catch (error) {
                console.error("Error signing out:", error);
                alert("Logout failed. Please try again."); // Using alert for critical user feedback
            }
        });
    }

    // --- Data Loading Functions ---

    async function loadDashboardStats() {
        try {
            const totalUsersSpan = document.getElementById('totalUsers');
            const totalPostsSpan = document.getElementById('totalPosts');
            const pendingKycSpan = document.getElementById('pendingKyc');
            const pendingMarketplaceSpan = document.getElementById('pendingMarketplace');

            totalUsersSpan.textContent = 'Loading...';
            totalPostsSpan.textContent = 'Loading...';
            pendingKycSpan.textContent = 'Loading...';
            pendingMarketplaceSpan.textContent = 'Loading...';

            const usersSnapshot = await getDocs(collection(db, 'users'));
            totalUsersSpan.textContent = usersSnapshot.size;

            const postsSnapshot = await getDocs(collection(db, 'posts')); // Assuming 'posts' collection
            totalPostsSpan.textContent = postsSnapshot.size;

            const pendingKycQuery = query(collection(db, 'kyc_applications'), where('status', '==', 'pending'));
            const pendingKycSnapshot = await getDocs(pendingKycQuery);
            pendingKycSpan.textContent = pendingKycSnapshot.size;

            const pendingMarketplaceQuery = query(collection(db, 'marketplace_listings'), where('status', '==', 'pending'));
            const pendingMarketplaceSnapshot = await getDocs(pendingMarketplaceQuery);
            pendingMarketplaceSpan.textContent = pendingMarketplaceSnapshot.size;

        } catch (error) {
            console.error("Error loading dashboard stats:", error);
            document.getElementById('dashboardStats').innerHTML = '<p style="color:red;">Failed to load dashboard statistics.</p>';
        }
    }

    async function loadUsers() {
        const userTableBody = document.getElementById('userTableBody');
        userTableBody.innerHTML = '<tr><td colspan="6">Loading users...</td></tr>'; // Initial loading message

        try {
            const usersCollectionRef = collection(db, 'users');
            // Listen to real-time updates for users
            onSnapshot(query(usersCollectionRef, orderBy('createdAt', 'desc')), (snapshot) => {
                userTableBody.innerHTML = ''; // Clear existing rows
                if (snapshot.empty) {
                    userTableBody.innerHTML = '<tr><td colspan="6">No users found.</td></tr>';
                    return;
                }
                snapshot.forEach(docSnap => {
                    const userData = docSnap.data();
                    const row = userTableBody.insertRow();
                    row.insertCell(0).textContent = docSnap.id; // UID
                    row.insertCell(1).textContent = userData.email || 'N/A';
                    row.insertCell(2).textContent = userData.pageName || 'N/A'; // Assuming 'pageName' field
                    row.insertCell(3).textContent = userData.role || 'user'; // Default to 'user' role
                    row.insertCell(4).textContent = userData.createdAt ? new Date(userData.createdAt.toDate()).toLocaleString() : 'N/A';

                    const actionsCell = row.insertCell(5);
                    actionsCell.classList.add('action-buttons');

                    const editButton = document.createElement('button');
                    editButton.textContent = 'Edit';
                    editButton.classList.add('edit-btn');
                    editButton.onclick = () => alert(`Edit User: ${docSnap.id}`); // Placeholder for edit functionality
                    actionsCell.appendChild(editButton);

                    const deleteButton = document.createElement('button');
                    deleteButton.textContent = 'Delete';
                    deleteButton.classList.add('delete-btn');
                    deleteButton.onclick = () => deleteUser(docSnap.id, userData.email);
                    actionsCell.appendChild(deleteButton);
                });
            }, (error) => {
                console.error("Error real-time loading users:", error);
                userTableBody.innerHTML = '<tr><td colspan="6" style="color:red;">Error loading users.</td></tr>';
            });
        } catch (error) {
            console.error("Error setting up user listener:", error);
            userTableBody.innerHTML = '<tr><td colspan="6" style="color:red;">Failed to retrieve users.</td></tr>';
        }
    }

    async function deleteUser(uid, email) {
        if (confirm(`Are you sure you want to delete user "${email}" (UID: ${uid})? This action cannot be undone and will not delete the Firebase Authentication user.`)) {
            try {
                // To fully delete a user (including Firebase Auth record), you need a backend function (Cloud Function)
                // This client-side function only deletes the user's Firestore document.
                await deleteDoc(doc(db, 'users', uid));
                console.log(`User document ${uid} deleted from Firestore.`);
                alert(`User "${email}" document deleted successfully from database.`);
                // The onSnapshot listener in loadUsers will automatically update the table
            } catch (error) {
                console.error("Error deleting user document:", error);
                alert(`Failed to delete user document for "${email}": ${error.message}`);
            }
        }
    }

    async function loadContent() {
        const contentTableBody = document.getElementById('contentTableBody');
        contentTableBody.innerHTML = '<tr><td colspan="6">Loading content...</td></tr>';

        try {
            const contentCollectionRef = collection(db, 'posts'); // Assuming general user-generated content is in 'posts'
            onSnapshot(query(contentCollectionRef, orderBy('createdAt', 'desc')), (snapshot) => {
                contentTableBody.innerHTML = '';
                if (snapshot.empty) {
                    contentTableBody.innerHTML = '<tr><td colspan="6">No content found.</td></tr>';
                    return;
                }
                snapshot.forEach(docSnap => {
                    const contentData = docSnap.data();
                    const row = contentTableBody.insertRow();
                    row.insertCell(0).textContent = docSnap.id;
                    row.insertCell(1).textContent = contentData.ownerUid || 'N/A';
                    row.insertCell(2).textContent = contentData.type || 'post'; // Default to 'post' if type is not set
                    row.insertCell(3).textContent = contentData.title || contentData.description?.substring(0, 50) + '...' || 'No Title/Description';
                    row.insertCell(4).textContent = contentData.createdAt ? new Date(contentData.createdAt.toDate()).toLocaleString() : 'N/A';

                    const actionsCell = row.insertCell(5);
                    actionsCell.classList.add('action-buttons');

                    const viewButton = document.createElement('button');
                    viewButton.textContent = 'View';
                    viewButton.classList.add('view-btn');
                    viewButton.onclick = () => alert(`View Content: ${docSnap.id}`); // Placeholder
                    actionsCell.appendChild(viewButton);

                    const deleteButton = document.createElement('button');
                    deleteButton.textContent = 'Delete';
                    deleteButton.classList.add('delete-btn');
                    deleteButton.onclick = () => deleteContent(docSnap.id, contentData.title || 'this content');
                    actionsCell.appendChild(deleteButton);
                });
            }, (error) => {
                console.error("Error real-time loading content:", error);
                contentTableBody.innerHTML = '<tr><td colspan="6" style="color:red;">Error loading content.</td></tr>';
            });
        } catch (error) {
            console.error("Error setting up content listener:", error);
            contentTableBody.innerHTML = '<tr><td colspan="6" style="color:red;">Failed to retrieve content.</td></tr>';
        }
    }

    async function deleteContent(contentId, contentTitle) {
        if (confirm(`Are you sure you want to delete "${contentTitle}" (ID: ${contentId})? This action cannot be undone.`)) {
            try {
                await deleteDoc(doc(db, 'posts', contentId)); // Assuming 'posts' collection
                console.log(`Content ${contentId} deleted.`);
                alert(`Content "${contentTitle}" deleted successfully.`);
            } catch (error) {
                console.error("Error deleting content:", error);
                alert(`Failed to delete content "${contentTitle}": ${error.message}`);
            }
        }
    }

    async function loadMarketplaceListings() {
        const marketplaceApprovalTableBody = document.getElementById('marketplaceApprovalTableBody');
        marketplaceApprovalTableBody.innerHTML = '<tr><td colspan="5">Loading marketplace listings...</td></tr>';

        try {
            const listingsQuery = query(collection(db, 'marketplace_listings'), where('status', '==', 'pending'), orderBy('createdAt', 'desc'));
            onSnapshot(listingsQuery, (snapshot) => {
                marketplaceApprovalTableBody.innerHTML = '';
                if (snapshot.empty) {
                    marketplaceApprovalTableBody.innerHTML = '<tr><td colspan="5">No pending marketplace listings.</td></tr>';
                    return;
                }
                snapshot.forEach(docSnap => {
                    const listingData = docSnap.data();
                    const row = marketplaceApprovalTableBody.insertRow();
                    row.insertCell(0).textContent = docSnap.id;
                    row.insertCell(1).textContent = listingData.ownerUid || 'N/A'; // Or owner's pageName/email
                    row.insertCell(2).textContent = listingData.title || 'No Title';
                    row.insertCell(3).textContent = listingData.status || 'N/A';

                    const actionsCell = row.insertCell(4);
                    actionsCell.classList.add('action-buttons');

                    const approveButton = document.createElement('button');
                    approveButton.textContent = 'Approve';
                    approveButton.classList.add('approve-btn');
                    approveButton.onclick = () => updateMarketplaceListingStatus(docSnap.id, 'approved', listingData.title);
                    actionsCell.appendChild(approveButton);

                    const rejectButton = document.createElement('button');
                    rejectButton.textContent = 'Reject';
                    rejectButton.classList.add('reject-btn');
                    rejectButton.onclick = () => updateMarketplaceListingStatus(docSnap.id, 'rejected', listingData.title);
                    actionsCell.appendChild(rejectButton);
                });
            }, (error) => {
                console.error("Error real-time loading marketplace listings:", error);
                marketplaceApprovalTableBody.innerHTML = '<tr><td colspan="5" style="color:red;">Error loading marketplace listings.</td></tr>';
            });
        } catch (error) {
            console.error("Error setting up marketplace listener:", error);
            marketplaceApprovalTableBody.innerHTML = '<tr><td colspan="5" style="color:red;">Failed to retrieve listings.</td></tr>';
        }
    }

    async function updateMarketplaceListingStatus(listingId, status, title) {
        if (confirm(`Are you sure you want to ${status} listing "${title}" (ID: ${listingId})?`)) {
            try {
                await updateDoc(doc(db, 'marketplace_listings', listingId), {
                    status: status,
                    approvedBy: auth.currentUser.uid,
                    approvedAt: new Date()
                });
                alert(`Listing "${title}" ${status} successfully.`);
            } catch (error) {
                console.error(`Error ${status} marketplace listing:`, error);
                alert(`Failed to ${status} listing "${title}": ${error.message}`);
            }
        }
    }

    async function loadKycApplications() {
        const kycTableBody = document.getElementById('kycTableBody');
        kycTableBody.innerHTML = '<tr><td colspan="5">Loading KYC applications...</td></tr>';

        const kycStatusFilter = document.getElementById('kycStatusFilter');
        let currentKycQuery;

        const setupKycListener = (filterStatus) => {
            let kycCollectionRef = collection(db, 'kyc_applications');
            if (filterStatus && filterStatus !== 'all') {
                currentKycQuery = query(kycCollectionRef, where('status', '==', filterStatus), orderBy('submissionDate', 'desc'));
            } else {
                currentKycQuery = query(kycCollectionRef, orderBy('submissionDate', 'desc'));
            }

            onSnapshot(currentKycQuery, (snapshot) => {
                kycTableBody.innerHTML = '';
                if (snapshot.empty) {
                    kycTableBody.innerHTML = '<tr><td colspan="5">No KYC applications found.</td></tr>';
                    return;
                }
                snapshot.forEach(docSnap => {
                    const kycData = docSnap.data();
                    const row = kycTableBody.insertRow();
                    row.insertCell(0).textContent = kycData.userUid || 'N/A';
                    row.insertCell(1).textContent = kycData.documentType || 'N/A';
                    row.insertCell(2).textContent = kycData.submissionDate ? new Date(kycData.submissionDate.toDate()).toLocaleString() : 'N/A';
                    row.insertCell(3).textContent = kycData.status || 'pending';

                    const actionsCell = row.insertCell(4);
                    actionsCell.classList.add('action-buttons');

                    if (kycData.status === 'pending') {
                        const approveButton = document.createElement('button');
                        approveButton.textContent = 'Approve';
                        approveButton.classList.add('approve-btn');
                        approveButton.onclick = () => updateKycStatus(docSnap.id, kycData.userUid, 'approved');
                        actionsCell.appendChild(approveButton);

                        const rejectButton = document.createElement('button');
                        rejectButton.textContent = 'Reject';
                        rejectButton.classList.add('reject-btn');
                        rejectButton.onclick = () => updateKycStatus(docSnap.id, kycData.userUid, 'rejected');
                        actionsCell.appendChild(rejectButton);
                    }
                    const viewButton = document.createElement('button');
                    viewButton.textContent = 'View Docs';
                    viewButton.classList.add('view-btn');
                    viewButton.onclick = () => alert(`View KYC Docs for ${kycData.userUid}`); // Placeholder: Link to storage or review UI
                    actionsCell.appendChild(viewButton);
                });
            }, (error) => {
                console.error("Error real-time loading KYC applications:", error);
                kycTableBody.innerHTML = '<tr><td colspan="5" style="color:red;">Error loading KYC applications.</td></tr>';
            });
        };

        // Initial load
        setupKycListener(kycStatusFilter.value);

        // Filter change listener
        kycStatusFilter.addEventListener('change', (e) => {
            setupKycListener(e.target.value);
        });
    }

    async function updateKycStatus(kycId, userUid, status) {
        if (confirm(`Are you sure you want to ${status} KYC application for user ${userUid}?`)) {
            try {
                await updateDoc(doc(db, 'kyc_applications', kycId), {
                    status: status,
                    reviewedBy: auth.currentUser.uid,
                    reviewedAt: new Date()
                });
                // Also update the user's role/status if KYC is approved
                if (status === 'approved') {
                    await updateDoc(doc(db, 'users', userUid), {
                        kycVerified: true,
                        // Optionally set a different role for verified users
                    });
                }
                alert(`KYC application for ${userUid} ${status} successfully.`);
            } catch (error) {
                console.error(`Error ${status} KYC application:`, error);
                alert(`Failed to ${status} KYC application for ${userUid}: ${error.message}`);
            }
        }
    }

    async function loadTransactions() {
        const transactionTableBody = document.getElementById('transactionTableBody');
        transactionTableBody.innerHTML = '<tr><td colspan="7">Loading transactions...</td></tr>';
        // This function would fetch transactions from a 'transactions' collection
        // and populate the table. Similar onSnapshot pattern as above.
        try {
            const transactionsQuery = query(collection(db, 'transactions'), orderBy('date', 'desc'));
            onSnapshot(transactionsQuery, (snapshot) => {
                transactionTableBody.innerHTML = '';
                if (snapshot.empty) {
                    transactionTableBody.innerHTML = '<tr><td colspan="7">No transactions found.</td></tr>';
                    return;
                }
                snapshot.forEach(docSnap => {
                    const transactionData = docSnap.data();
                    const row = transactionTableBody.insertRow();
                    row.insertCell(0).textContent = docSnap.id;
                    row.insertCell(1).textContent = transactionData.userUid || 'N/A';
                    row.insertCell(2).textContent = transactionData.type || 'N/A';
                    row.insertCell(3).textContent = transactionData.amount ? `$${transactionData.amount.toFixed(2)}` : 'N/A';
                    row.insertCell(4).textContent = transactionData.date ? new Date(transactionData.date.toDate()).toLocaleString() : 'N/A';
                    row.insertCell(5).textContent = transactionData.status || 'N/A';
                    const actionsCell = row.insertCell(6);
                    actionsCell.classList.add('action-buttons');
                    const viewButton = document.createElement('button');
                    viewButton.textContent = 'Details';
                    viewButton.classList.add('view-btn');
                    viewButton.onclick = () => alert(`View transaction details for: ${docSnap.id}`);
                    actionsCell.appendChild(viewButton);
                });
            });
        } catch (error) {
            console.error("Error loading transactions:", error);
            transactionTableBody.innerHTML = '<tr><td colspan="7" style="color:red;">Error loading transactions.</td></tr>';
        }
    }

    // --- Form Submissions ---

    // Create Announcement
    document.getElementById('createAnnouncementForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const titleInput = document.getElementById('announcementTitle');
        const contentInput = document.getElementById('announcementContent');

        const title = titleInput.value.trim();
        const content = contentInput.value.trim();

        if (!title || !content) {
            alert('Please fill in both title and content for the announcement.');
            return;
        }

        try {
            await addDoc(collection(db, 'announcements'), {
                title: title,
                content: content,
                createdAt: new Date(),
                createdBy: auth.currentUser.uid,
                adminEmail: auth.currentUser.email
            });
            alert('Announcement published successfully!');
            titleInput.value = ''; // Clear form
            contentInput.value = ''; // Clear form
        } catch (error) {
            console.error("Error publishing announcement:", error);
            alert("Failed to publish announcement: " + error.message);
        }
    });

    // Update Platform Settings
    document.getElementById('updateSettingsForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const registrationOpen = document.getElementById('registrationOpen').checked;
        const maintenanceMode = document.getElementById('maintenanceMode').checked;

        try {
            // Assuming a single 'platform_settings' document in a 'settings' collection
            const settingsDocRef = doc(db, 'settings', 'platform_settings');
            await updateDoc(settingsDocRef, {
                registrationOpen: registrationOpen,
                maintenanceMode: maintenanceMode,
                lastUpdated: new Date(),
                updatedBy: auth.currentUser.uid
            }, { merge: true }); // Use merge to avoid overwriting other settings
            alert('Platform settings updated successfully!');
        } catch (error) {
            console.error("Error updating platform settings:", error);
            alert("Failed to update settings: " + error.message);
        }
    });

    async function loadPlatformSettings() {
        const registrationOpenToggle = document.getElementById('registrationOpen');
        const maintenanceModeToggle = document.getElementById('maintenanceMode');

        try {
            const settingsDocRef = doc(db, 'settings', 'platform_settings');
            const settingsDocSnap = await getDoc(settingsDocRef);
            if (settingsDocSnap.exists()) {
                const settings = settingsDocSnap.data();
                registrationOpenToggle.checked = settings.registrationOpen || false;
                maintenanceModeToggle.checked = settings.maintenanceMode || false;
            } else {
                console.log("No platform settings document found. Creating default.");
                // Create default settings if they don't exist
                await setDoc(settingsDocRef, { // Use setDoc with a fixed ID
                    registrationOpen: true,
                    maintenanceMode: false,
                    createdAt: new Date(),
                    createdBy: "system"
                }, { merge: false }); // Ensure it creates if not exists, doesn't merge if no doc to merge with
                registrationOpenToggle.checked = true; // Set UI to default
                maintenanceModeToggle.checked = false; // Set UI to default
            }
        } catch (error) {
            console.error("Error loading platform settings:", error);
            alert("Error loading platform settings. Please check console.");
        }
    }


    // --- Filter Functionality (Placeholders) ---
    document.getElementById('userSearchInput').addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const rows = document.querySelectorAll('#userTableBody tr');
        rows.forEach(row => {
            // Skip header or initial loading message rows
            if (row.cells.length < 6) return;

            const email = row.cells[1].textContent.toLowerCase();
            const pageName = row.cells[2].textContent.toLowerCase();
            if (email.includes(searchTerm) || pageName.includes(searchTerm)) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });
    });

    // Content search and type filter (similar logic needed for implementation)
    // document.getElementById('contentSearchInput').addEventListener('input', () => { /* ... */ });
    // document.getElementById('contentTypeFilter').addEventListener('change', () => { /* ... */ });

    // Transaction search and type filter (similar logic needed for implementation)
    // document.getElementById('transactionSearchInput').addEventListener('input', () => { /* ... */ });
    // document.getElementById('transactionTypeFilter').addEventListener('change', () => { /* ... */ });

}); // End DOMContentLoaded
