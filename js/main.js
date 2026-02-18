/**
 * GovSchemes India - Main JavaScript
 * Handles data fetching, rendering, and interaction logic.
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Constants ---
    const API_URL = './data/schemes.json';

    // --- State ---
    let schemesData = [];

    // --- Page Elements ---
    const featuredGrid = document.getElementById('featuredSchemesGrid');
    const allSchemesGrid = document.getElementById('allSchemesGrid');
    const detailsContainer = document.getElementById('schemeDetailsContainer');
    const searchInput = document.getElementById('schemeSearch');
    const searchPageInput = document.getElementById('schemeSearchPage');
    const categoryCards = document.querySelectorAll('.category-card');
    const catFilter = document.getElementById('categoryFilter');
    const eligFilter = document.getElementById('eligibilityFilter');
    const resetBtn = document.getElementById('resetFilters');

    // View Toggles
    const viewGridBtn = document.getElementById('viewGrid');
    const viewListBtn = document.getElementById('viewList');
    let currentView = 'grid'; // 'grid' or 'list'

    const mobileBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');

    // --- Initialization Router ---
    init();

    function init() {
        setupMobileMenu();

        // Fetch data once and then route
        fetchSchemes().then(data => {
            schemesData = data;

            if (featuredGrid) initHomePage();
            if (allSchemesGrid) initSchemesPage();
            if (detailsContainer) initDetailsPage();

            // Eligibility & Doc Forms
            const eligibilityForm = document.getElementById('eligibilityForm');
            const documentForm = document.getElementById('documentForm');
            if (eligibilityForm || documentForm) initEligibilityPage(eligibilityForm, documentForm);
        });
    }

    // --- Data Fetching ---
    async function fetchSchemes() {
        try {
            const response = await fetch(API_URL);
            if (!response.ok) throw new Error('Failed to load schemes');
            return await response.json();
        } catch (error) {
            console.error('Error:', error);
            return [];
        }
    }

    // --- Page Logic ---

    function initHomePage() {
        renderSchemes(schemesData.slice(0, 6), featuredGrid);

        if (searchInput) {
            const quickResults = document.getElementById('heroSearchResults');

            searchInput.addEventListener('input', (e) => {
                const term = e.target.value.toLowerCase();
                if (term.length < 2) {
                    quickResults.style.display = 'none';
                    return;
                }

                const filtered = filterData(schemesData, term, 'All', 'All');
                renderQuickResults(filtered.slice(0, 5), quickResults);
                quickResults.style.display = 'block';

                // Also update the featured grid below
                renderSchemes(filtered.slice(0, 6), featuredGrid);
            });

            // Close dropdown when clicking outside
            document.addEventListener('click', (e) => {
                if (!e.target.closest('.search-box')) {
                    quickResults.style.display = 'none';
                }
            });
        }

        categoryCards.forEach(card => {
            card.addEventListener('click', () => {
                const category = card.dataset.category;
                window.location.href = `schemes.html?category=${category}`;
            });
        });
    }

    function initSchemesPage() {
        const urlParams = new URLSearchParams(window.location.search);

        // Mode 1: Eligibility Results
        if (urlParams.get('mode') === 'eligibility') {
            const gender = urlParams.get('gender');
            const age = parseInt(urlParams.get('age')) || 0;
            const category = urlParams.get('category');
            const income = urlParams.get('income');

            // Hide standard filters to avoid confusion or reset them
            if (document.querySelector('.filters-container')) {
                document.querySelector('.filters-container').style.display = 'none';
            }
            // Add a "Back to Filters" button
            const header = document.querySelector('.section-header');
            if (header) {
                const backBtn = document.createElement('a');
                backBtn.href = 'schemes.html';
                backBtn.className = 'btn-outline';
                backBtn.innerHTML = '<i class="fa-solid fa-arrow-left"></i> Back to All Schemes';
                backBtn.style.marginTop = '15px';
                backBtn.style.display = 'inline-block';
                header.appendChild(backBtn);
                header.querySelector('h2').innerText = 'Schemes Matching Your Profile';
            }

            const recommendations = getEligibilityRecommendations(gender, age, category, income);
            renderCategorizedSchemes(recommendations, allSchemesGrid);

        } else if (urlParams.get('mode') === 'document') {
            // Mode 2: Document Search Results
            const docType = urlParams.get('doc');

            if (document.querySelector('.filters-container')) {
                document.querySelector('.filters-container').style.display = 'none';
            }
            const header = document.querySelector('.section-header');
            if (header) {
                const backBtn = document.createElement('a');
                backBtn.href = 'schemes.html';
                backBtn.className = 'btn-outline';
                backBtn.innerHTML = '<i class="fa-solid fa-arrow-left"></i> Back to All Schemes';
                backBtn.style.marginTop = '15px';
                backBtn.style.display = 'inline-block';
                header.appendChild(backBtn);
                header.querySelector('h2').innerText = `Schemes requiring '${docType}'`;
            }

            const filtered = schemesData.filter(scheme =>
                scheme.documents.some(d => d.toLowerCase().includes(docType.toLowerCase()))
            );
            renderCategorizedSchemes(filtered, allSchemesGrid);

        } else {
            // Mode 3: Standard Browsing
            const initialCat = urlParams.get('category') || 'All';
            if (catFilter && initialCat !== 'All') {
                catFilter.value = initialCat;
            }

            applyFilters();

            // Event Listeners for Filters
            if (searchPageInput) searchPageInput.addEventListener('input', applyFilters);
            if (catFilter) catFilter.addEventListener('change', applyFilters);
            if (eligFilter) eligFilter.addEventListener('change', applyFilters);
            if (resetBtn) resetBtn.addEventListener('click', resetFilters);

            // View Toggle Listeners
            if (viewGridBtn && viewListBtn) {
                viewGridBtn.addEventListener('click', () => {
                    currentView = 'grid';
                    toggleViewButtons();
                    applyFilters();
                });
                viewListBtn.addEventListener('click', () => {
                    currentView = 'list';
                    toggleViewButtons();
                    applyFilters();
                });
            }
        }
    }

    function toggleViewButtons() {
        if (currentView === 'grid') {
            viewGridBtn.classList.add('active');
            viewListBtn.classList.remove('active');
            allSchemesGrid.classList.remove('schemes-list-view');
            allSchemesGrid.classList.add('schemes-grid');
        } else {
            viewGridBtn.classList.remove('active');
            viewListBtn.classList.add('active');
            allSchemesGrid.classList.remove('schemes-grid');
            allSchemesGrid.classList.add('schemes-list-view');
        }
    }

    function initDetailsPage() {
        const urlParams = new URLSearchParams(window.location.search);
        const schemeId = urlParams.get('id');

        const scheme = schemesData.find(s => s.id === schemeId);

        if (scheme) {
            renderDetails(scheme);
        } else {
            detailsContainer.innerHTML = '<div class="no-results" style="text-align:center;"><h3>Scheme not found</h3><p>The requested scheme does not exist or has been removed.</p><a href="schemes.html" class="btn-outline">Go Back</a></div>';
        }
    }

    function initEligibilityPage(eligibilityForm, documentForm) {
        if (eligibilityForm) {
            eligibilityForm.addEventListener('submit', (e) => {
                e.preventDefault();

                const gender = document.getElementById('userGender').value;
                const age = parseInt(document.getElementById('userAge').value);
                const category = document.getElementById('userCategory').value;
                const income = document.getElementById('userIncome').value;

                // Redirect to schemes page with params
                const params = new URLSearchParams({
                    mode: 'eligibility',
                    gender: gender,
                    age: age,
                    category: category,
                    income: income
                });

                window.location.href = `schemes.html?${params.toString()}`;
            });
        }

        if (documentForm) {
            documentForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const doc = document.getElementById('userDocument').value;
                // Redirect to schemes.html in document search mode
                window.location.href = `schemes.html?mode=document&doc=${encodeURIComponent(doc)}`;
            });
        }
    }

    // --- Helper Functions ---

    function renderCategorizedSchemes(schemes, container) {
        container.innerHTML = '';

        if (schemes.length === 0) {
            container.innerHTML = '<p class="no-results" style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 20px;">No schemes found matching your criteria. Try adjusting your filters.</p>';
            return;
        }

        // Group by Category
        const grouped = schemes.reduce((acc, scheme) => {
            if (!acc[scheme.category]) acc[scheme.category] = [];
            acc[scheme.category].push(scheme);
            return acc;
        }, {});

        // Render each group
        Object.keys(grouped).forEach(category => {
            const groupDiv = document.createElement('div');
            groupDiv.className = 'category-group';

            const schemesHtml = grouped[category].map(scheme => `
                <div class="scheme-card">
                    <div class="scheme-header">
                        <span class="scheme-tag">${scheme.category}</span>
                        <h3>${scheme.name}</h3>
                    </div>
                    <div class="scheme-body">
                        <p class="scheme-desc">${truncateText(scheme.description, 90)}</p>
                    <div class="scheme-meta">
                            <span><i class="fa-solid fa-user-check"></i> ${scheme.eligibility}</span>
                        </div>
                        <div style="display: flex; gap: 10px; margin-top: auto;">
                            <a href="scheme-details.html?id=${scheme.id}" class="btn-outline" style="flex:1; text-align:center;">Details</a>
                            <a href="${scheme.link}" target="_blank" class="btn-primary" style="flex:1; text-align:center; padding: 10px; font-size: 0.9rem;">Apply <i class="fa-solid fa-external-link-alt"></i></a>
                        </div>
                    </div>
                </div>
            `).join('');

            groupDiv.innerHTML = `
                <h4 class="category-title"><i class="fa-solid fa-folder-open"></i> ${category} Schemes</h4>
                <div class="schemes-grid">
                    ${schemesHtml}
                </div>
            `;

            container.appendChild(groupDiv);
        });
    }

    function getEligibilityRecommendations(gender, age, category, income) {
        return schemesData.filter(scheme => {
            let score = 0;
            const eligText = scheme.eligibility.toLowerCase();
            const catText = scheme.category.toLowerCase();
            const nameText = scheme.name.toLowerCase();

            // 1. Mandatory Exclusions (simplistic logic)
            // If scheme is strictly for women and user is Male
            if ((eligText.includes('women') || eligText.includes('girl')) && !eligText.includes('families') && gender === 'Male') {
                // But wait, "Poor Families" might include men. 
                // Stricter check: if it says "Girl Child" or "Women" explicitly and ONLY that.
                // For safety: if elig contains "Women" and user is Male, likely not for him unless it says "Families"
                if (!eligText.includes('families') && !eligText.includes('household')) return false;
            }

            // 2. Age Check (Basic parsing)
            // If scheme has age range "18-40", check if user age fits.
            const ageMatch = eligText.match(/(\d+)-(\d+)/);
            if (ageMatch) {
                const minAge = parseInt(ageMatch[1]);
                const maxAge = parseInt(ageMatch[2]);
                if (age < minAge || age > maxAge) return false;
            }

            // 3. Category Match (The Core Logic)

            // Universal Schemes
            if (eligText.includes('all citizens')) return true;

            // Income Based
            if (income === 'Low' && (eligText.includes('low income') || eligText.includes('bpl') || eligText.includes('poor'))) {
                return true;
            }

            // Occupation/Type Based
            if (category === 'Farmer' && (eligText.includes('farmer') || catText.includes('agriculture'))) return true;
            if (category === 'Student' && (eligText.includes('student') || eligText.includes('youth') || catText.includes('education'))) return true;
            if (category === 'Business' && (eligText.includes('entrepreneur') || catText.includes('business'))) return true;
            if (category === 'Street Vendor' && (eligText.includes('vendor') || nameText.includes('svanidhi'))) return true;
            if (category === 'Senior Citizen' && (eligText.includes('senior') || nameText.includes('pension'))) return true;

            // Gender Based
            if (gender === 'Female' && (eligText.includes('women') || eligText.includes('girl'))) return true;

            return false;
        });
    }

    function filterData(data, term, cat, elig) {
        return data.filter(scheme => {
            const matchesTerm = term === '' ||
                scheme.name.toLowerCase().includes(term) ||
                scheme.description.toLowerCase().includes(term);
            const matchesCat = cat === 'All' || scheme.category === cat;
            // Simple eligibility matching (exact or formatting) -> In real app, might need complex parsing
            // Here we check if the string includes the filter value
            const matchesElig = elig === 'All' ||
                scheme.eligibility.includes(elig) ||
                (elig === 'Students' && (scheme.eligibility.includes('Youth') || scheme.eligibility.includes('Student'))) ||
                (elig === 'Women' && (scheme.eligibility.includes('Girl') || scheme.category.includes('Women')));

            return matchesTerm && matchesCat && matchesElig;
        });
    }

    function applyFilters() {
        const term = searchPageInput ? searchPageInput.value.toLowerCase() : '';
        const cat = catFilter ? catFilter.value : 'All';
        const elig = eligFilter ? eligFilter.value : 'All';

        const filtered = filterData(schemesData, term, cat, elig);

        if (currentView === 'grid') {
            renderSchemes(filtered, allSchemesGrid);
        } else {
            renderSchemesList(filtered, allSchemesGrid);
        }
    }

    function resetFilters() {
        if (searchPageInput) searchPageInput.value = '';
        if (catFilter) catFilter.value = 'All';
        if (eligFilter) eligFilter.value = 'All';
        applyFilters();
    }

    function renderSchemes(schemes, container) {
        container.innerHTML = '';

        if (schemes.length === 0) {
            container.innerHTML = '<p class="no-results" style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">No schemes found matching your criteria.</p>';
            return;
        }

        schemes.forEach(scheme => {
            const card = document.createElement('div');
            card.className = 'scheme-card';
            card.innerHTML = `
                <div class="scheme-header">
                    <span class="scheme-tag">${scheme.category}</span>
                    <h3>${scheme.name}</h3>
                </div>
                <div class="scheme-body">
                    <p class="scheme-desc">${truncateText(scheme.description, 90)}</p>
                    <div class="scheme-meta">
                        <span><i class="fa-solid fa-user-check"></i> ${scheme.eligibility}</span>
                    </div>
                    <div style="display: flex; gap: 10px; margin-top: auto;">
                        <a href="scheme-details.html?id=${scheme.id}" class="btn-outline" style="flex:1; text-align:center;">Details</a>
                        <a href="${scheme.link}" target="_blank" class="btn-primary" style="flex:1; text-align:center; padding: 10px; font-size: 0.9rem;">Apply <i class="fa-solid fa-external-link-alt"></i></a>
                    </div>
                </div>
            `;
            container.appendChild(card);
        });
    }

    function renderSchemesList(schemes, container) {
        container.innerHTML = '';

        if (schemes.length === 0) {
            container.innerHTML = '<p class="no-results" style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">No schemes found matching your criteria.</p>';
            return;
        }

        schemes.forEach(scheme => {
            const item = document.createElement('div');
            item.className = 'scheme-list-item';

            // Format Benefits bullet points for list view (max 3)
            const benefitsPreview = scheme.benefits.slice(0, 3).map(b => `<li>${b}</li>`).join('');

            item.innerHTML = `
                <div class="list-content">
                    <div class="list-header">
                        <div>
                            <span class="scheme-tag">${scheme.category}</span>
                            <h3>${scheme.name}</h3>
                        </div>
                    </div>
                    <p class="list-desc">${scheme.description}</p>
                    
                    <div class="list-details-row">
                        <div>
                            <strong><i class="fa-solid fa-user-check"></i> Eligibility</strong>
                            <span>${scheme.eligibility}</span>
                        </div>
                        <div>
                            <strong><i class="fa-solid fa-gift"></i> Key Benefits</strong>
                            <ul style="padding-left: 20px; margin: 0; color: var(--text-muted); font-size: 0.9rem;">${benefitsPreview}</ul>
                        </div>
                    </div>
                </div>
                <div class="list-actions">
                    <a href="scheme-details.html?id=${scheme.id}" class="btn-outline" style="text-align:center;">View Details</a>
                    <a href="${scheme.link}" target="_blank" class="btn-primary" style="text-align:center;">Apply Now <i class="fa-solid fa-external-link-alt"></i></a>
                </div>
            `;
            container.appendChild(item);
        });
    }

    function renderDetails(scheme) {
        const benefitsHtml = scheme.benefits.map(b => `<li>${b}</li>`).join('');
        const docsHtml = scheme.documents.map(d => `<li>${d}</li>`).join('');

        const html = `
            <div class="details-header">
                <span class="scheme-tag">${scheme.category}</span>
                <h1>${scheme.name}</h1>
                <div class="details-meta">
                    <span><i class="fa-solid fa-users"></i> Eligibility: ${scheme.eligibility}</span>
                    <span><i class="fa-solid fa-refresh"></i> Updated: 2026</span>
                </div>
                <p class="lead" style="font-size: 1.1rem; line-height: 1.6; margin-top: 20px;">${scheme.description}</p>
                <div style="margin-top: 30px;">
                    <a href="${scheme.link}" target="_blank" class="apply-btn">APPLY NOW - Official Portal <i class="fa-solid fa-external-link-alt" style="margin-left: 5px;"></i></a>
                </div>
            </div>

            <div class="details-section">
                <h2><i class="fa-solid fa-gift"></i> Key Benefits</h2>
                <ul class="info-list">
                    ${benefitsHtml}
                </ul>
            </div>

            <div class="details-section">
                <h2><i class="fa-solid fa-file-alt"></i> Documents Required</h2>
                <ul class="info-list">
                    ${docsHtml}
                </ul>
            </div>
        `;
        detailsContainer.innerHTML = html;
    }

    function renderQuickResults(schemes, container) {
        if (schemes.length === 0) {
            container.innerHTML = '<div style="padding: 15px; text-align: center; color: var(--text-muted);">No matching schemes found.</div>';
            return;
        }

        container.innerHTML = schemes.map(scheme => `
            <div class="quick-result-item">
                <div class="qr-info">
                    <h4>${scheme.name}</h4>
                    <p>${scheme.category} • ${truncateText(scheme.description, 60)}</p>
                </div>
                <div style="display:flex; gap: 8px;">
                    <a href="scheme-details.html?id=${scheme.id}" class="btn-outline" style="padding: 5px 10px; font-size: 0.75rem;">Info</a>
                    <a href="${scheme.link}" target="_blank" class="qr-apply-btn">Apply Now</a>
                </div>
            </div>
        `).join('');
    }

    function truncateText(text, limit) {
        if (text.length <= limit) return text;
        return text.substring(0, limit) + '...';
    }

    function setupMobileMenu() {
        if (mobileBtn && navLinks) {
            mobileBtn.addEventListener('click', () => {
                const isFlex = navLinks.style.display === 'flex';
                navLinks.style.display = isFlex ? 'none' : 'flex';

                if (!isFlex) {
                    navLinks.style.flexDirection = 'column';
                    navLinks.style.position = 'absolute';
                    navLinks.style.top = '70px';
                    navLinks.style.left = '0';
                    navLinks.style.width = '100%';
                    navLinks.style.background = 'rgba(11, 31, 58, 0.98)';
                    navLinks.style.padding = '20px';
                    navLinks.style.zIndex = '999';
                }
            });
        }
    }
});
