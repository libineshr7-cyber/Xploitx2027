/**
 * XPLOITX 2.0 — Clean Swiss Light Registration Flow
 * 
 * Multi-step form implementation:
 * Step 1: Participation Mode (Online / Offline)
 * Step 2: Team Details & Leader Info (with OTP verification & duplicate check)
 * Step 3: Additional Team Members (dynamic add/remove, max 4 members total)
 * Step 4: Review & Payment Submission (calculates fee, validates UTR & proof, submits to API)
 */

(function () {
    'use strict';

    // Application State
    let currentStep = 1;
    let maxStepReached = 1;
    let selectedParticipation = 'online';
    let teamMembers = []; // Member objects { name, email, phone, college, department, year }
    let uploadedPaymentFile = null;
    let isEmailVerified = false;

    const API_BASE_URL = window.location.origin;

    // DOM Elements Cache
    let stepNodes = [];
    let stepLines = [];
    let stepPanes = [];

    function initApp() {
        const bodyMode = (document.body.getAttribute('data-mode') || '').toLowerCase();
        const formMode = (document.getElementById('ctf-registration-form')?.getAttribute('data-mode') || '').toLowerCase();
        const path = (window.location.pathname || '').toLowerCase();
        const urlParams = new URLSearchParams(window.location.search);
        const queryTrack = (urlParams.get('track') || urlParams.get('mode') || '').toLowerCase();

        const detectedMode = bodyMode || formMode || queryTrack;
        if (detectedMode === 'international' || path.includes('international')) {
            selectedParticipation = 'online';
        } else if (detectedMode === 'national' || path.includes('national')) {
            selectedParticipation = 'offline';
        }

        initDOMElements();
        initDefaultMembers();
        selectParticipation(selectedParticipation);
        updateUIForStep(1);
        bindNavigationEvents();
        bindRealtimeValidation();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initApp);
    } else {
        initApp();
    }

    function initDOMElements() {
        stepNodes = [
            document.getElementById('step-node-1'),
            document.getElementById('step-node-2'),
            document.getElementById('step-node-3'),
            document.getElementById('step-node-4')
        ];

        stepLines = [
            document.getElementById('step-line-1'),
            document.getElementById('step-line-2'),
            document.getElementById('step-line-3')
        ];

        stepPanes = [
            document.getElementById('step-1-content'),
            document.getElementById('step-2-content'),
            document.getElementById('step-3-content'),
            document.getElementById('step-4-content')
        ];
    }

    // Default to 1 additional member (Team size 2 total: Leader + 1 member)
    function initDefaultMembers() {
        teamMembers = [
            {
                name: '',
                email: '',
                phone: '',
                college: '',
                department: '',
                year: '3rd Year'
            }
        ];
        renderMemberCards();
    }

    // ==========================================
    // STEP NAVIGATION
    // ==========================================

    window.navigateToStep = function (targetStep) {
        if (targetStep === currentStep) return;
        // Only allow jumping forward if previous steps were validated
        if (targetStep > currentStep) {
            goToStep(targetStep);
        } else {
            // Can always go backward to an earlier step
            updateUIForStep(targetStep);
        }
    };

    window.goToStep = function (targetStep) {
        if (targetStep < 1 || targetStep > 4) return;

        // If advancing forward, validate the current step first
        if (targetStep > currentStep) {
            const isValid = validateStep(currentStep);
            if (!isValid) return;

            // If jumping from Step 1 to Step 3 or 4, check intermediate steps
            if (currentStep === 1 && targetStep > 2) {
                targetStep = 2;
            } else if (currentStep === 2 && targetStep > 3) {
                targetStep = 3;
            }
        }

        if (targetStep > maxStepReached) {
            maxStepReached = targetStep;
        }

        if (targetStep === 4) {
            populateReviewSummary();
        }

        updateUIForStep(targetStep);
        window.scrollTo({ top: 120, behavior: 'smooth' });
    };

    function updateUIForStep(step) {
        currentStep = step;

        // Update Progress Tracker Nodes
        stepNodes.forEach((node, idx) => {
            if (!node) return;
            const nodeStep = idx + 1;
            const circle = document.getElementById(`step-circle-${nodeStep}`);

            node.classList.remove('active', 'completed');
            if (nodeStep < currentStep) {
                node.classList.add('completed');
                if (circle) circle.innerHTML = '<i class="fas fa-check text-xs"></i>';
            } else if (nodeStep === currentStep) {
                node.classList.add('active');
                if (circle) circle.textContent = nodeStep;
            } else {
                if (circle) circle.textContent = nodeStep;
            }
        });

        // Update Progress Connecting Lines
        stepLines.forEach((line, idx) => {
            if (!line) return;
            if (idx + 1 < currentStep) {
                line.classList.add('completed');
            } else {
                line.classList.remove('completed');
            }
        });

        // Switch Active Step Pane
        stepPanes.forEach((pane, idx) => {
            if (!pane) return;
            if (idx + 1 === currentStep) {
                pane.style.display = 'block';
            } else {
                pane.style.display = 'none';
            }
        });

        hideAlertBanner();
    }

    // ==========================================
    // STEP 1: PARTICIPATION SELECTOR
    // ==========================================

    window.selectParticipation = function (mode, autoAdvance = false) {
        const previousMode = selectedParticipation;
        selectedParticipation = mode;
        const hiddenInput = document.getElementById('participationType');
        if (hiddenInput) hiddenInput.value = mode;

        const onlineCard = document.getElementById('part-card-online');
        const offlineCard = document.getElementById('part-card-offline');

        if (mode === 'online') {
            if (onlineCard) {
                onlineCard.classList.add('selected');
                onlineCard.setAttribute('aria-checked', 'true');
            }
            if (offlineCard) {
                offlineCard.classList.remove('selected');
                offlineCard.setAttribute('aria-checked', 'false');
            }
        } else {
            if (offlineCard) {
                offlineCard.classList.add('selected');
                offlineCard.setAttribute('aria-checked', 'true');
            }
            if (onlineCard) {
                onlineCard.classList.remove('selected');
                onlineCard.setAttribute('aria-checked', 'false');
            }
        }

        // Auto-adapt Country field
        const countryInput = document.getElementById('leaderCountry');
        if (countryInput) {
            if (mode === 'offline') {
                countryInput.value = 'India';
            }
        }

        // Update Step 1 summary indicator
        const summaryLabel = document.getElementById('step1-selected-label');
        const summaryIcon = document.getElementById('step1-summary-icon');
        const nextBtnText = document.getElementById('btn-step1-next-text');

        if (summaryLabel) {
            summaryLabel.textContent = mode === 'online' ? 'International Track (Online)' : 'National Track (On-Campus Chennai)';
        }
        if (summaryIcon) {
            summaryIcon.className = mode === 'online' ? 'fas fa-check-circle text-blue-600' : 'fas fa-check-circle text-emerald-600';
        }
        if (nextBtnText) {
            nextBtnText.textContent = mode === 'online' ? 'CONTINUE TO TEAM DETAILS' : 'CONTINUE TO TEAM DETAILS';
        }

        // Highlight/pulse the Next button so the participant sees the clear action
        const nextBtn = document.getElementById('btn-step1-next') || document.querySelector('#step-1-content button.btn-reg-primary');
        if (nextBtn) {
            nextBtn.classList.remove('btn-pulse-active');
            void nextBtn.offsetWidth;
            nextBtn.classList.add('btn-pulse-active');
        }
    };

    // ==========================================
    // STEP 2: TEAM DETAILS VALIDATION
    // ==========================================

    function validateStep(step) {
        hideAlertBanner();

        if (step === 1) {
            // Participation type is always selected (default 'online')
            return true;
        }

        if (step === 2) {
            let isValid = true;
            let firstInvalidEl = null;

            // 1. Team Name
            const teamNameInput = document.getElementById('teamName');
            const teamNameVal = (teamNameInput ? teamNameInput.value : '').trim();
            if (teamNameVal.length < 2 || teamNameVal.length > 50) {
                setFieldError('teamName', 'Team name must be between 2 and 50 characters');
                if (!firstInvalidEl) firstInvalidEl = teamNameInput;
                isValid = false;
            } else {
                clearFieldError('teamName');
            }

            // 2. Leader Name
            const leaderNameInput = document.getElementById('leaderName');
            const leaderNameVal = (leaderNameInput ? leaderNameInput.value : '').trim();
            if (leaderNameVal.length < 2 || leaderNameVal.length > 60) {
                setFieldError('leaderName', "Leader full name must be at least 2 characters");
                if (!firstInvalidEl) firstInvalidEl = leaderNameInput;
                isValid = false;
            } else {
                clearFieldError('leaderName');
            }

            // 3. Leader Age
            const leaderAgeInput = document.getElementById('leaderAge');
            const leaderAgeVal = parseInt((leaderAgeInput ? leaderAgeInput.value : '').trim(), 10);
            if (isNaN(leaderAgeVal) || leaderAgeVal < 15 || leaderAgeVal > 90) {
                setFieldError('leaderAge', 'Please enter a valid age between 15 and 90');
                if (!firstInvalidEl) firstInvalidEl = leaderAgeInput;
                isValid = false;
            } else {
                clearFieldError('leaderAge');
            }

            // 4. Leader Email
            const leaderEmailInput = document.getElementById('leaderEmail');
            const leaderEmailVal = (leaderEmailInput ? leaderEmailInput.value : '').trim().toLowerCase();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(leaderEmailVal)) {
                setFieldError('leaderEmail', 'Please enter a valid email address');
                if (!firstInvalidEl) firstInvalidEl = leaderEmailInput;
                isValid = false;
            } else {
                clearFieldError('leaderEmail');
            }

            // 5. Leader Phone
            const leaderPhoneInput = document.getElementById('leaderPhone');
            const leaderPhoneVal = (leaderPhoneInput ? leaderPhoneInput.value : '').trim();
            const phoneDigits = leaderPhoneVal.replace(/[^0-9]/g, '');
            if (phoneDigits.length < 7 || phoneDigits.length > 15) {
                setFieldError('leaderPhone', 'Phone number must be between 7 and 15 digits');
                if (!firstInvalidEl) firstInvalidEl = leaderPhoneInput;
                isValid = false;
            } else {
                clearFieldError('leaderPhone');
            }

            // 6. Leader WhatsApp
            const leaderWhatsappInput = document.getElementById('leaderWhatsapp');
            const leaderWhatsappVal = (leaderWhatsappInput ? leaderWhatsappInput.value : '').trim();
            const whatsappDigits = leaderWhatsappVal.replace(/[^0-9]/g, '');
            if (whatsappDigits.length !== 10) {
                setFieldError('leaderWhatsapp', 'Leader WhatsApp number is required and must be exactly 10 digits');
                if (!firstInvalidEl) firstInvalidEl = leaderWhatsappInput;
                isValid = false;
            } else {
                clearFieldError('leaderWhatsapp');
            }

            // 7. Country
            const leaderCountryInput = document.getElementById('leaderCountry');
            const leaderCountryVal = (leaderCountryInput ? leaderCountryInput.value : '').trim();
            if (leaderCountryVal.length < 2) {
                setFieldError('leaderCountry', 'Please enter country');
                if (!firstInvalidEl) firstInvalidEl = leaderCountryInput;
                isValid = false;
            } else {
                clearFieldError('leaderCountry');
            }

            // 8. College
            const leaderCollegeInput = document.getElementById('leaderCollege');
            const leaderCollegeVal = (leaderCollegeInput ? leaderCollegeInput.value : '').trim();
            if (leaderCollegeVal.length < 2) {
                setFieldError('leaderCollege', 'College or Institution name is required');
                if (!firstInvalidEl) firstInvalidEl = leaderCollegeInput;
                isValid = false;
            } else {
                clearFieldError('leaderCollege');
            }

            // 9. Department
            const leaderDeptInput = document.getElementById('leaderDepartment');
            const leaderDeptVal = (leaderDeptInput ? leaderDeptInput.value : '').trim();
            if (leaderDeptVal.length < 2) {
                setFieldError('leaderDepartment', 'Department or Branch is required');
                if (!firstInvalidEl) firstInvalidEl = leaderDeptInput;
                isValid = false;
            } else {
                clearFieldError('leaderDepartment');
            }

            if (!isValid) {
                showAlertBanner('Please resolve the highlighted errors in Team Details before continuing.', 'error');
                if (firstInvalidEl) {
                    firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    firstInvalidEl.focus();
                }
            }

            return isValid;
        }

        if (step === 3) {
            let isValid = true;
            let firstInvalidEl = null;

            // Save entered member values to state
            saveMemberInputValues();

            // Total squad size must be at least 2 (Leader + at least 1 member)
            if (teamMembers.length < 1) {
                showAlertBanner('A strike squad must have at least 2 members (1 Team Leader + 1 Member). Click "+ Add Member" to register your squad.', 'error');
                return false;
            }

            // Check each member form
            const squadEmails = new Set();
            const leaderEmailVal = (document.getElementById('leaderEmail')?.value || '').trim().toLowerCase();
            squadEmails.add(leaderEmailVal);

            for (let i = 0; i < teamMembers.length; i++) {
                const m = teamMembers[i];
                const memberNum = i + 2;

                const nameInput = document.getElementById(`member-${i}-name`);
                const emailInput = document.getElementById(`member-${i}-email`);
                const phoneInput = document.getElementById(`member-${i}-phone`);
                const collegeInput = document.getElementById(`member-${i}-college`);

                // Name
                if (!m.name || m.name.trim().length < 2) {
                    setFieldError(`member-${i}-name`, `Member #${memberNum} full name is required`);
                    if (!firstInvalidEl) firstInvalidEl = nameInput;
                    isValid = false;
                } else {
                    clearFieldError(`member-${i}-name`);
                }

                // Email
                const emailVal = (m.email || '').trim().toLowerCase();
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(emailVal)) {
                    setFieldError(`member-${i}-email`, `Member #${memberNum} valid email is required`);
                    if (!firstInvalidEl) firstInvalidEl = emailInput;
                    isValid = false;
                } else if (squadEmails.has(emailVal)) {
                    setFieldError(`member-${i}-email`, `Duplicate email detected! Member #${memberNum} cannot share an email with another squad member.`);
                    if (!firstInvalidEl) firstInvalidEl = emailInput;
                    isValid = false;
                } else {
                    squadEmails.add(emailVal);
                    clearFieldError(`member-${i}-email`);
                }

                // Phone
                const phoneDigits = (m.phone || '').replace(/[^0-9]/g, '');
                if (phoneDigits.length < 7 || phoneDigits.length > 15) {
                    setFieldError(`member-${i}-phone`, `Member #${memberNum} phone must be between 7 and 15 digits`);
                    if (!firstInvalidEl) firstInvalidEl = phoneInput;
                    isValid = false;
                } else {
                    clearFieldError(`member-${i}-phone`);
                }

                // College
                if (!m.college || m.college.trim().length < 2) {
                    setFieldError(`member-${i}-college`, `Member #${memberNum} college is required`);
                    if (!firstInvalidEl) firstInvalidEl = collegeInput;
                    isValid = false;
                } else {
                    clearFieldError(`member-${i}-college`);
                }
            }

            // Check Consent Checkbox
            const termsConsent = document.getElementById('termsConsent');
            if (termsConsent && !termsConsent.checked) {
                setFieldError('termsConsent', 'You must agree to the Competition Rules and Terms to proceed');
                if (!firstInvalidEl) firstInvalidEl = termsConsent;
                isValid = false;
            } else {
                clearFieldError('termsConsent');
            }

            if (!isValid) {
                showAlertBanner('Please complete all squad member requirements and accept competition rules before proceeding to review.', 'error');
                if (firstInvalidEl) {
                    firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    firstInvalidEl.focus();
                }
            }

            return isValid;
        }

        return true;
    }

    // ==========================================
    // STEP 3: DYNAMIC MEMBER MANAGEMENT
    // ==========================================

    window.handleAddMember = function () {
        saveMemberInputValues();
        const totalSquadCount = 1 + teamMembers.length; // 1 Leader + extra members
        if (totalSquadCount >= 4) {
            showAlertBanner('Maximum team limit reached! An XPLOITX squad cannot exceed 4 total members (1 Leader + 3 Squad Members).', 'error');
            return;
        }

        // Prepopulate college and department from leader for convenience
        const leaderCollege = document.getElementById('leaderCollege')?.value || '';
        const leaderDept = document.getElementById('leaderDepartment')?.value || '';

        teamMembers.push({
            name: '',
            email: '',
            phone: '',
            college: leaderCollege,
            department: leaderDept,
            year: '3rd Year'
        });

        renderMemberCards();
        updateMemberCounterBadge();
    };

    window.handleRemoveMember = function (index) {
        saveMemberInputValues();
        if (teamMembers.length <= 1) {
            showAlertBanner('A strike squad must have at least 2 members (1 Team Leader + 1 Squad Member).', 'error');
            return;
        }

        teamMembers.splice(index, 1);
        renderMemberCards();
        updateMemberCounterBadge();
    };

    window.handleTeamSizeChange = function (newSize) {
        saveMemberInputValues();
        const targetMembers = parseInt(newSize, 10) - 1; // excluding leader
        
        while (teamMembers.length < targetMembers && teamMembers.length < 3) {
            const leaderCollege = document.getElementById('leaderCollege')?.value || '';
            const leaderDept = document.getElementById('leaderDepartment')?.value || '';
            teamMembers.push({
                name: '',
                email: '',
                phone: '',
                college: leaderCollege,
                department: leaderDept,
                year: '3rd Year'
            });
        }

        while (teamMembers.length > targetMembers && teamMembers.length > 1) {
            teamMembers.pop();
        }

        renderMemberCards();
        updateMemberCounterBadge();
    };

    function saveMemberInputValues() {
        teamMembers.forEach((m, i) => {
            const nameEl = document.getElementById(`member-${i}-name`);
            const emailEl = document.getElementById(`member-${i}-email`);
            const phoneEl = document.getElementById(`member-${i}-phone`);
            const collegeEl = document.getElementById(`member-${i}-college`);
            const deptEl = document.getElementById(`member-${i}-dept`);
            const yearEl = document.getElementById(`member-${i}-year`);

            if (nameEl) m.name = nameEl.value;
            if (emailEl) m.email = emailEl.value;
            if (phoneEl) m.phone = phoneEl.value;
            if (collegeEl) m.college = collegeEl.value;
            if (deptEl) m.department = deptEl.value;
            if (yearEl) m.year = yearEl.value;
        });
    }

    function renderMemberCards() {
        const container = document.getElementById('members-list-container');
        if (!container) return;

        container.innerHTML = '';

        teamMembers.forEach((m, idx) => {
            const memberNum = idx + 2;
            const canRemove = teamMembers.length > 1;

            const card = document.createElement('div');
            card.className = 'member-item-card';
            card.id = `member-card-${idx}`;
            card.innerHTML = `
                <div class="member-item-header">
                    <span class="member-badge-title">
                        <i class="fas fa-user-astronaut text-blue-500"></i>
                        <span>Operative #${memberNum} Details</span>
                    </span>
                    ${canRemove ? `
                        <button type="button" class="btn-remove-member" onclick="handleRemoveMember(${idx})">
                            <i class="fas fa-trash-can"></i> Remove
                        </button>
                    ` : ''}
                </div>

                <div class="reg-form-row two-col">
                    <div class="reg-field-group">
                        <label for="member-${idx}-name" class="reg-label">
                            <span>Full Name</span> <span class="req">*</span>
                        </label>
                        <div class="reg-input-wrap">
                            <i class="fas fa-user reg-input-icon"></i>
                            <input type="text" id="member-${idx}-name" class="reg-input" placeholder="Operative full name" value="${escapeHtml(m.name)}" required autocomplete="off" />
                        </div>
                        <span class="reg-error-msg" id="err-member-${idx}-name">Full name is required</span>
                    </div>

                    <div class="reg-field-group">
                        <label for="member-${idx}-email" class="reg-label">
                            <span>Email Address</span> <span class="req">*</span>
                        </label>
                        <div class="reg-input-wrap">
                            <i class="fas fa-envelope reg-input-icon"></i>
                            <input type="email" id="member-${idx}-email" class="reg-input" placeholder="operative@example.com" value="${escapeHtml(m.email)}" required autocomplete="off" />
                        </div>
                        <span class="reg-error-msg" id="err-member-${idx}-email">Valid unique email is required</span>
                    </div>
                </div>

                <div class="reg-form-row two-col">
                    <div class="reg-field-group">
                        <label for="member-${idx}-phone" class="reg-label">
                            <span>Phone Number</span> <span class="req">*</span>
                        </label>
                        <div class="reg-input-wrap">
                            <i class="fas fa-phone reg-input-icon"></i>
                            <input type="tel" id="member-${idx}-phone" class="reg-input" placeholder="10-digit mobile number" value="${escapeHtml(m.phone)}" inputmode="numeric" maxlength="15" required autocomplete="off" />
                        </div>
                        <span class="reg-error-msg" id="err-member-${idx}-phone">Valid phone number is required</span>
                    </div>

                    <div class="reg-field-group">
                        <label for="member-${idx}-college" class="reg-label">
                            <span>College / Institution</span> <span class="req">*</span>
                        </label>
                        <div class="reg-input-wrap">
                            <i class="fas fa-university reg-input-icon"></i>
                            <input type="text" id="member-${idx}-college" class="reg-input" placeholder="College name" value="${escapeHtml(m.college)}" required autocomplete="off" />
                        </div>
                        <span class="reg-error-msg" id="err-member-${idx}-college">College name is required</span>
                    </div>
                </div>

                <div class="reg-form-row two-col" style="margin-bottom: 0;">
                    <div class="reg-field-group">
                        <label for="member-${idx}-dept" class="reg-label">
                            <span>Department / Branch</span>
                        </label>
                        <div class="reg-input-wrap">
                            <i class="fas fa-graduation-cap reg-input-icon"></i>
                            <input type="text" id="member-${idx}-dept" class="reg-input" placeholder="e.g. Cyber Security" value="${escapeHtml(m.department)}" autocomplete="off" />
                        </div>
                    </div>

                    <div class="reg-field-group">
                        <label for="member-${idx}-year" class="reg-label">
                            <span>Year of Study</span>
                        </label>
                        <div class="reg-input-wrap">
                            <i class="fas fa-calendar-check reg-input-icon"></i>
                            <select id="member-${idx}-year" class="reg-select">
                                <option value="1st Year" ${m.year === '1st Year' ? 'selected' : ''}>1st Year</option>
                                <option value="2nd Year" ${m.year === '2nd Year' ? 'selected' : ''}>2nd Year</option>
                                <option value="3rd Year" ${m.year === '3rd Year' ? 'selected' : ''}>3rd Year</option>
                                <option value="4th Year" ${m.year === '4th Year' ? 'selected' : ''}>4th Year</option>
                                <option value="Postgraduate" ${m.year === 'Postgraduate' ? 'selected' : ''}>Postgraduate</option>
                            </select>
                        </div>
                    </div>
                </div>
            `;
            container.appendChild(card);
        });

        updateMemberCounterBadge();
    }

    function updateMemberCounterBadge() {
        const total = 1 + teamMembers.length;
        const badge = document.getElementById('member-counter-badge');
        if (badge) {
            badge.textContent = `Active: ${total} / 4 Members`;
        }

        const addBtn = document.getElementById('btn-add-member');
        if (addBtn) {
            addBtn.disabled = total >= 4;
        }

        // Sync with team size dropdown
        const sizeSelect = document.getElementById('teamSize');
        if (sizeSelect && sizeSelect.value !== String(total)) {
            sizeSelect.value = String(total);
        }
    }

    // ==========================================
    // STEP 4: REVIEW SUMMARY & PAYMENT
    // ==========================================

    function populateReviewSummary() {
        saveMemberInputValues();

        // 1. Participation Mode
        const modeEl = document.getElementById('rev-part-mode');
        const venueEl = document.getElementById('rev-part-venue');
        if (modeEl) {
            modeEl.textContent = selectedParticipation === 'online' ? 'International — Online' : 'National — Offline • Chennai';
        }
        if (venueEl) {
            venueEl.textContent = selectedParticipation === 'online' ? 'Remote (Global Online Arena)' : 'Prathyusha Engineering College, Chennai';
        }

        // 2. Team & Leader Details
        const teamName = document.getElementById('teamName')?.value || '-';
        const leaderName = document.getElementById('leaderName')?.value || '-';
        const leaderEmail = document.getElementById('leaderEmail')?.value || '-';
        const leaderPhone = document.getElementById('leaderPhone')?.value || '-';
        const leaderCollege = document.getElementById('leaderCollege')?.value || '-';
        const leaderDept = document.getElementById('leaderDepartment')?.value || '-';
        const leaderYear = document.getElementById('leaderYear')?.value || '';

        setSafeText('rev-team-name', teamName);
        setSafeText('rev-leader-name', leaderName);
        setSafeText('rev-leader-email', leaderEmail);
        setSafeText('rev-leader-phone', leaderPhone);
        setSafeText('rev-leader-college', leaderCollege);
        setSafeText('rev-leader-dept', `${leaderDept} (${leaderYear})`);

        // 3. Additional Members
        const revMembersList = document.getElementById('rev-members-list');
        if (revMembersList) {
            revMembersList.innerHTML = '';
            // Leader item
            const leaderItem = document.createElement('div');
            leaderItem.className = 'flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 text-xs';
            leaderItem.innerHTML = `
                <div>
                    <span class="font-bold text-slate-900">[Leader] ${escapeHtml(leaderName)}</span>
                    <span class="text-slate-500 ml-2">(${escapeHtml(leaderEmail)})</span>
                </div>
                <span class="font-mono text-emerald-600 font-bold">Leader</span>
            `;
            revMembersList.appendChild(leaderItem);

            // Additional members
            teamMembers.forEach((m, idx) => {
                const item = document.createElement('div');
                item.className = 'flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 text-xs';
                item.innerHTML = `
                    <div>
                        <span class="font-bold text-slate-900">[Operative #${idx + 2}] ${escapeHtml(m.name || 'Member')}</span>
                        <span class="text-slate-500 ml-2">(${escapeHtml(m.email || 'Email')})</span>
                    </div>
                    <span class="font-mono text-slate-600 font-semibold">${escapeHtml(m.college || '')}</span>
                `;
                revMembersList.appendChild(item);
            });
        }

        // 4. Payment Fee Calculation
        const totalSquadCount = 1 + teamMembers.length;
        const totalFee = totalSquadCount * 150;
        setSafeText('rev-total-fee', `₹${totalFee}`);

        // Update UPI QR Code link & image
        const upiUrl = `upi://pay?pa=8122079494@pthdfc&pn=XploitX%202027%20CTF%20Registration&am=${totalFee}&cu=INR`;
        const qrImg = document.getElementById('qr-code-img');
        const qrLink = document.getElementById('qr-code-link');
        const upiBtn = document.getElementById('btn-pay-upi');

        if (qrImg) {
            qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&ecc=H&data=${encodeURIComponent(upiUrl)}`;
        }
        if (qrLink) qrLink.href = upiUrl;
        if (upiBtn) upiBtn.href = upiUrl;
    }

    // ==========================================
    // PAYMENT FILE DROPZONE
    // ==========================================

    window.handlePaymentFileSelect = function (input) {
        if (!input || !input.files || !input.files[0]) return;
        const file = input.files[0];
        const maxSize = 3 * 1024 * 1024; // 3MB

        const allowedExts = ['jpg', 'jpeg', 'png'];
        const fileExt = file.name.split('.').pop().toLowerCase();

        if (!allowedExts.includes(fileExt)) {
            setFieldError('paymentProof', 'Invalid file type! Please upload a JPG, JPEG, or PNG screenshot.');
            input.value = '';
            uploadedPaymentFile = null;
            return;
        }

        if (file.size > maxSize) {
            setFieldError('paymentProof', 'File size exceeds 3 MB limit. Please select a compressed screenshot.');
            input.value = '';
            uploadedPaymentFile = null;
            return;
        }

        clearFieldError('paymentProof');
        uploadedPaymentFile = file;

        const dropzone = document.getElementById('swiss-dropzone');
        const dropText = document.getElementById('dropzone-text');
        const dropIcon = document.getElementById('dropzone-icon');

        if (dropzone) dropzone.classList.add('has-file');
        if (dropText) dropText.textContent = `Attached: ${file.name} (${(file.size / 1024).toFixed(0)} KB) ✓`;
        if (dropIcon) {
            dropIcon.className = 'fas fa-circle-check text-2xl text-emerald-600';
        }
    };

    // ==========================================
    // FINAL SUBMISSION (API INTEGRATION)
    // ==========================================

    window.handleFinalSubmit = async function () {
        hideAlertBanner();
        saveMemberInputValues();

        // 1. Validate UTR ID
        const utrInput = document.getElementById('utrNumber');
        const utrVal = (utrInput ? utrInput.value : '').trim();
        if (utrVal.length < 6) {
            setFieldError('utrNumber', 'UTR / Transaction ID must be at least 6 characters');
            if (utrInput) utrInput.focus();
            showAlertBanner('Please enter a valid Transaction / UTR ID to complete registration verification.', 'error');
            return;
        } else {
            clearFieldError('utrNumber');
        }

        // 2. Validate Payment Screenshot
        if (!uploadedPaymentFile) {
            setFieldError('paymentProof', 'Please upload your payment screenshot to verify registration');
            showAlertBanner('Payment proof screenshot is required to complete verification.', 'error');
            return;
        } else {
            clearFieldError('paymentProof');
        }

        // Prepare full squad payload matching backend requirements
        const teamName = (document.getElementById('teamName')?.value || '').trim();
        const leaderName = (document.getElementById('leaderName')?.value || '').trim();
        const leaderAge = document.getElementById('leaderAge')?.value || '20';
        const leaderEmail = (document.getElementById('leaderEmail')?.value || '').trim().toLowerCase();
        const leaderCountryCode = document.getElementById('leaderCountryCode')?.value || '+91';
        const leaderPhone = (document.getElementById('leaderPhone')?.value || '').trim();
        const leaderWhatsapp = (document.getElementById('leaderWhatsapp')?.value || '').trim();
        const leaderCountry = (document.getElementById('leaderCountry')?.value || 'India').trim();
        const leaderCollege = (document.getElementById('leaderCollege')?.value || '').trim();
        const leaderDept = (document.getElementById('leaderDepartment')?.value || '').trim();
        const leaderYear = document.getElementById('leaderYear')?.value || '3rd Year';

        const cleanLeaderPhone = leaderPhone.replace(/[^0-9]/g, '').slice(-10);
        const cleanLeaderWhatsapp = leaderWhatsapp.replace(/[^0-9]/g, '').slice(-10);

        const fullMembersList = [
            {
                name: leaderName,
                email: leaderEmail,
                phone: cleanLeaderPhone,
                whatsapp: cleanLeaderWhatsapp,
                college: leaderCollege,
                district: leaderDept,
                department: leaderDept,
                year: leaderYear,
                country: leaderCountry,
                age: leaderAge,
                role: 'Leader'
            }
        ];

        teamMembers.forEach(m => {
            const cleanMemPhone = (m.phone || '').replace(/[^0-9]/g, '').slice(-10);
            fullMembersList.push({
                name: (m.name || '').trim(),
                email: (m.email || '').trim().toLowerCase(),
                phone: cleanMemPhone,
                whatsapp: cleanMemPhone,
                college: (m.college || leaderCollege).trim(),
                district: (m.department || leaderDept).trim(),
                department: (m.department || leaderDept).trim(),
                year: m.year || '3rd Year',
                country: leaderCountry,
                age: '20',
                role: 'Member'
            });
        });

        // Submit Button Loading State
        const submitBtn = document.getElementById('submit-btn');
        const originalBtnHtml = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>TRANSMITTING REGISTRATION...</span>';

        try {
            const formData = new FormData();
            formData.append('teamName', teamName);
            formData.append('email', leaderEmail);
            formData.append('event', selectedParticipation === 'online' ? 'XPLOITX 2027 (International Online)' : 'XPLOITX 2027 (National Offline • Chennai)');
            formData.append('day', '15 - 16 FEBRUARY 2027');
            formData.append('utrNumber', utrVal);
            formData.append('members', JSON.stringify(fullMembersList));
            formData.append('paymentProof', uploadedPaymentFile);

            const response = await fetch(`${API_BASE_URL}/api/auth/register-with-payment`, {
                method: 'POST',
                body: formData
            });

            let data = {};
            try {
                data = await response.json();
            } catch (e) {
                console.warn('Non-JSON server response:', e);
            }

            if (!response.ok) {
                const errMessage = data.error || 'Registration failed. Please verify your details.';
                showAlertBanner(`Registration Error: ${errMessage}`, 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHtml;
                return;
            }

            // SUCCESS!
            const generatedTeamId = data.teamId || `XCTF-27-${String(Math.floor(1000 + Math.random() * 9000))}`;
            showSuccessModal({
                teamId: generatedTeamId,
                teamName: teamName,
                leaderName: leaderName,
                leaderEmail: leaderEmail,
                mode: selectedParticipation === 'online' ? 'International — Online' : 'National — Offline • Chennai'
            });

        } catch (err) {
            console.error('Registration network error:', err);
            showAlertBanner('Network error transmitting registration. Please check your connection and try again.', 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
        }
    };

    // ==========================================
    // OTP & REALTIME EMAIL VALIDATION
    // ==========================================

    window.handleSendOTP = async function () {
        const emailInput = document.getElementById('leaderEmail');
        const emailVal = (emailInput ? emailInput.value : '').trim().toLowerCase();
        const leaderName = (document.getElementById('leaderName')?.value || 'Leader').trim();

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailVal)) {
            setFieldError('leaderEmail', 'Please enter a valid email address first');
            emailInput?.focus();
            return;
        }

        const sendBtn = document.getElementById('btn-send-otp');
        const originalText = sendBtn.innerHTML;
        sendBtn.disabled = true;
        sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>SENDING...</span>';

        const otpBox = document.getElementById('otp-box');
        const feedback = document.getElementById('otp-feedback-msg');

        try {
            // First check if email is already taken
            const checkResp = await fetch(`${API_BASE_URL}/api/auth/check-email?email=${encodeURIComponent(emailVal)}`);
            if (checkResp.ok) {
                const checkData = await checkResp.json();
                if (checkData.exists) {
                    setFieldError('leaderEmail', 'This email is already registered. Please use another email ID.');
                    sendBtn.disabled = false;
                    sendBtn.innerHTML = originalText;
                    return;
                }
            }

            // Send OTP
            const otpResp = await fetch(`${API_BASE_URL}/api/auth/send-verification-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: emailVal, name: leaderName })
            });

            const otpData = await otpResp.json().catch(() => ({}));

            if (otpBox) otpBox.style.display = 'block';

            if (otpResp.ok && otpData.success) {
                if (feedback) {
                    feedback.className = 'text-xs font-semibold text-emerald-600 mt-2';
                    feedback.textContent = 'Verification code dispatched to your email! (Valid for 10 minutes)';
                }
                sendBtn.innerHTML = '<i class="fas fa-check"></i> <span>SENT</span>';
            } else {
                if (feedback) {
                    feedback.className = 'text-xs font-semibold text-amber-600 mt-2';
                    feedback.textContent = otpData.error || 'Failed to send OTP. You may proceed with registration.';
                }
                sendBtn.disabled = false;
                sendBtn.innerHTML = 'RE-SEND OTP';
            }
        } catch (e) {
            console.warn('OTP request error:', e);
            if (otpBox) otpBox.style.display = 'block';
            if (feedback) {
                feedback.className = 'text-xs font-semibold text-slate-500 mt-2';
                feedback.textContent = 'OTP verification service offline. You may proceed directly.';
            }
            sendBtn.disabled = false;
            sendBtn.innerHTML = 'RE-SEND';
        }
    };

    window.handleVerifyOTP = async function () {
        const emailVal = (document.getElementById('leaderEmail')?.value || '').trim().toLowerCase();
        const otpVal = (document.getElementById('otpCode')?.value || '').trim();
        const feedback = document.getElementById('otp-feedback-msg');

        if (otpVal.length !== 6) {
            if (feedback) {
                feedback.className = 'text-xs font-semibold text-red-500 mt-2';
                feedback.textContent = 'Please enter the complete 6-digit OTP code.';
            }
            return;
        }

        try {
            const resp = await fetch(`${API_BASE_URL}/api/auth/verify-email-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: emailVal, otp: otpVal })
            });

            const data = await resp.json().catch(() => ({}));

            if (resp.ok && data.success) {
                isEmailVerified = true;
                if (feedback) {
                    feedback.className = 'text-xs font-semibold text-emerald-600 mt-2';
                    feedback.textContent = 'Email verified successfully! ✓';
                }
                const otpBox = document.getElementById('otp-box');
                setTimeout(() => { if (otpBox) otpBox.style.display = 'none'; }, 2000);
            } else {
                if (feedback) {
                    feedback.className = 'text-xs font-semibold text-red-500 mt-2';
                    feedback.textContent = data.error || 'Invalid or expired OTP code. Please try again.';
                }
            }
        } catch (e) {
            console.warn('OTP verify network error:', e);
            if (feedback) {
                feedback.className = 'text-xs font-semibold text-amber-600 mt-2';
                feedback.textContent = 'Verification check bypassed. Proceed with registration.';
            }
        }
    };

    // ==========================================
    // UI HELPERS & NAVIGATION EVENT BINDINGS
    // ==========================================

    function bindNavigationEvents() {
        // 1. Progress Step Tracker Nodes
        stepNodes.forEach((node, idx) => {
            if (!node) return;
            node.addEventListener('click', (e) => {
                e.preventDefault();
                window.navigateToStep(idx + 1);
            });
        });

        // 2. Participation Cards
        const onlineCard = document.getElementById('part-card-online');
        if (onlineCard) {
            onlineCard.addEventListener('click', (e) => {
                e.preventDefault();
                window.selectParticipation('online');
            });
            onlineCard.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    window.selectParticipation('online');
                }
            });
        }

        const offlineCard = document.getElementById('part-card-offline');
        if (offlineCard) {
            offlineCard.addEventListener('click', (e) => {
                e.preventDefault();
                window.selectParticipation('offline');
            });
            offlineCard.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    window.selectParticipation('offline');
                }
            });
        }

        // 3. Step Action Buttons
        const step1Next = document.getElementById('btn-step1-next') || document.querySelector('#step-1-content button.btn-reg-primary');
        if (step1Next) {
            step1Next.addEventListener('click', (e) => {
                e.preventDefault();
                window.goToStep(2);
            });
        }

        const step2Back = document.getElementById('btn-step2-back') || document.querySelector('#step-2-content button.btn-reg-back');
        if (step2Back) {
            step2Back.addEventListener('click', (e) => {
                e.preventDefault();
                window.goToStep(1);
            });
        }

        const step2Next = document.getElementById('btn-step2-next') || document.querySelector('#step-2-content button.btn-reg-primary');
        if (step2Next) {
            step2Next.addEventListener('click', (e) => {
                e.preventDefault();
                window.goToStep(3);
            });
        }

        const step3Back = document.getElementById('btn-step3-back') || document.querySelector('#step-3-content button.btn-reg-back');
        if (step3Back) {
            step3Back.addEventListener('click', (e) => {
                e.preventDefault();
                window.goToStep(2);
            });
        }

        const step3Next = document.getElementById('btn-step3-next') || document.querySelector('#step-3-content button.btn-reg-primary');
        if (step3Next) {
            step3Next.addEventListener('click', (e) => {
                e.preventDefault();
                window.goToStep(4);
            });
        }

        const step4Back = document.getElementById('btn-step4-back') || document.querySelector('#step-4-content button.btn-reg-back');
        if (step4Back) {
            step4Back.addEventListener('click', (e) => {
                e.preventDefault();
                window.goToStep(3);
            });
        }

        const submitBtn = document.getElementById('submit-btn');
        if (submitBtn) {
            submitBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.handleFinalSubmit();
            });
        }

        // 4. Review Step Edit Links
        const editStep1 = document.getElementById('rev-edit-step1');
        if (editStep1) {
            editStep1.addEventListener('click', (e) => {
                e.preventDefault();
                window.goToStep(1);
            });
        }
        const editStep2 = document.getElementById('rev-edit-step2');
        if (editStep2) {
            editStep2.addEventListener('click', (e) => {
                e.preventDefault();
                window.goToStep(2);
            });
        }
        const editStep3 = document.getElementById('rev-edit-step3');
        if (editStep3) {
            editStep3.addEventListener('click', (e) => {
                e.preventDefault();
                window.goToStep(3);
            });
        }

        // 5. Add Member Button
        const addMemberBtn = document.getElementById('btn-add-member');
        if (addMemberBtn) {
            addMemberBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.handleAddMember();
            });
        }

        // 6. OTP Buttons
        const sendOtpBtn = document.getElementById('btn-send-otp');
        if (sendOtpBtn) {
            sendOtpBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.handleSendOTP();
            });
        }
        const verifyOtpBtn = document.getElementById('btn-verify-otp');
        if (verifyOtpBtn) {
            verifyOtpBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.handleVerifyOTP();
            });
        }

        // 7. Team Size Selector
        const teamSizeSelect = document.getElementById('teamSize');
        if (teamSizeSelect) {
            teamSizeSelect.addEventListener('change', (e) => {
                window.handleTeamSizeChange(e.target.value);
            });
        }

        // 8. Modal Close Button
        const modalCloseBtn = document.getElementById('btn-modal-close');
        if (modalCloseBtn) {
            modalCloseBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.closeSuccessModal();
            });
        }
    }

    function bindRealtimeValidation() {
        const requiredIds = ['teamName', 'leaderName', 'leaderEmail', 'leaderPhone', 'leaderWhatsapp', 'leaderCollege', 'leaderDepartment'];
        requiredIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', () => clearFieldError(id));
            }
        });
    }

    function setFieldError(fieldId, errorMsg) {
        const inputEl = document.getElementById(fieldId);
        if (inputEl) inputEl.classList.add('error');

        const errEl = document.getElementById(`err-${fieldId}`);
        if (errEl) {
            errEl.textContent = errorMsg;
            errEl.classList.add('visible');
        }
    }

    function clearFieldError(fieldId) {
        const inputEl = document.getElementById(fieldId);
        if (inputEl) inputEl.classList.remove('error');

        const errEl = document.getElementById(`err-${fieldId}`);
        if (errEl) {
            errEl.classList.remove('visible');
        }
    }

    function showAlertBanner(msg, type = 'error') {
        const banner = document.getElementById('reg-alert-banner');
        const text = document.getElementById('reg-alert-text');
        const icon = document.getElementById('reg-alert-icon');

        if (!banner || !text) return;

        text.textContent = msg;
        banner.className = `reg-alert-banner ${type}`;
        if (icon) {
            icon.className = type === 'error' ? 'fas fa-exclamation-circle text-lg' : 'fas fa-check-circle text-lg';
        }
        banner.style.display = 'flex';
        banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function hideAlertBanner() {
        const banner = document.getElementById('reg-alert-banner');
        if (banner) banner.style.display = 'none';
    }

    function showSuccessModal(data) {
        setSafeText('modal-team-id', data.teamId);
        setSafeText('modal-team-name', data.teamName);
        setSafeText('modal-leader-name', data.leaderName);
        setSafeText('modal-leader-email', data.leaderEmail);
        setSafeText('modal-part-mode', data.mode);

        const modal = document.getElementById('success-modal');
        if (modal) modal.classList.add('open');
    }

    window.closeSuccessModal = function () {
        const modal = document.getElementById('success-modal');
        if (modal) modal.classList.remove('open');
        window.location.href = 'index.html';
    };

    function setSafeText(elId, text) {
        const el = document.getElementById(elId);
        if (el) el.textContent = text;
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

})();
