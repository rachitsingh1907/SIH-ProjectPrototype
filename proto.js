// Global simple storage for demo (in-memory). Real app should persist to server/db.
const storage = {
    csvAdmin: null,
    csvSchool: null,
    settings: { lectureDuration: 45, labDuration: 90, lunchDuration: 30, noOfSections: 1 },
    schoolSettings: { lectureDuration: 40, lunchDuration: 30 },
    generated: {}, // keyed by section
    instituteType: '' // 'college' or 'school'
};

// Utility: hide all major divs then show requested
function showPage(pageId) {
    document.querySelectorAll('body > div, body > main').forEach(el => el.classList.add('hidden'));
    const el = document.getElementById(pageId);
    if (el) el.classList.remove('hidden');
    // Scroll to top of page container for better UX
    window.scrollTo(0, 0);
}

// initial: show front
showPage('front');

function validateAndShowDept(type) {
    let name;

    if (type === 'college') {
        name = document.getElementById('collegeName').value.trim();
        if (!name) { alert('Please fill all fields'); return; }

        document.getElementById('instituteNameDisplay').innerText = name;
        document.getElementById('directorRoleBtn').classList.remove('hidden');
        document.getElementById('principalRoleBtn').classList.add('hidden');
        storage.instituteType = 'college';

        populateDepartmentDropdown('college'); // Populate dropdown
        showPage('department'); // ✅ Show department selection only for college
    }

    else if (type === 'school') {
        name = document.getElementById('schoolName').value.trim();
        if (!name) { alert('Please fill all fields'); return; }

        storage.instituteType = 'school';
        document.getElementById('instituteNameDisplay').innerText = name;
        document.getElementById('directorRoleBtn').classList.add('hidden');
        document.getElementById('principalRoleBtn').classList.remove('hidden');

        showPage('schoolRoles'); // ✅ Skip department, go straight to login
    }
}

function populateDepartmentDropdown(type) {
    const select = document.getElementById('departmentSelect');
    select.innerHTML = '<option value=""></option>';

    if (type === 'college') {
        const collegeDepartments = [
            'CSE', 'AIML', 'DS', 'Cyber Security',
            'Mechanical', 'Electrical', 'Civil'
        ];

        collegeDepartments.forEach(dept => {
            const option = document.createElement('option');
            option.value = dept.toLowerCase().replace(' ', '_');
            option.textContent = dept;
            select.appendChild(option);
        });
    }
}

function handleDepartmentChange() {
    const selectedDept = document.getElementById('departmentSelect').value;
    const roleButtons = document.getElementById('roleButtons');

    if (selectedDept) {
        roleButtons.classList.remove('hidden');
    } else {
        roleButtons.classList.add('hidden');
    }
}

function showDeptLogin(dept) {
    // build id like 'loginDirector', 'loginAdmin', 'loginPrincipal', 'loginFaculty'
    // ensure first letter uppercase
    const page = 'login' + dept.charAt(0).toUpperCase() + dept.slice(1);
    showPage(page);
}

function showPreviousDashboard() {
    if (!document.getElementById('dashboardDirector').classList.contains('hidden')) showPage('dashboardDirector');
    else if (!document.getElementById('dashboardPrincipal').classList.contains('hidden')) showPage('dashboardPrincipal');
    else if (!document.getElementById('dashboardSchoolPrincipal').classList.contains('hidden')) showPage('dashboardSchoolPrincipal');
    else showPage('dashboardDirector');
}

function showDashboard(dept) {
    if (dept === 'admin') {
        document.getElementById('adminName').innerText = (document.getElementById('adminUser').value || 'Admin') + ' • Admin';
        showPage('dashboardAdmin');
    } else if (dept === 'director') {
        document.getElementById('directorName').innerText = (document.getElementById('directorUser').value || 'Director') + ' • Director';
        showPage('dashboardDirector');
    } else if (dept === 'principal') {
        document.getElementById('principalName').innerText = (document.getElementById('principalUser').value || 'Principal');
        showPage('dashboardPrincipal');
    } else if (dept === 'faculty') {
        document.getElementById('facultyName').innerText = (document.getElementById('facultyUser').value || 'Faculty') + ' • Faculty';
        showPage('dashboardFaculty');
        renderFacultyTimetable();
    } else if (dept === 'schoolPrincipal') {
        document.getElementById('schoolPrincipalName').innerText = (document.getElementById('schoolUser').value || 'School Principal');
        showPage('dashboardSchoolPrincipal');
    } else if (dept === 'schoolAdmin') {
        document.getElementById('schoolAdminName').innerText = (document.getElementById('schoolUser').value || 'School Admin');
        showPage('dashboardSchoolAdmin');
    }
}

// CSV preview for admin/school. Keep simple CSV parse
function previewCSV(event, who = 'admin') {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
        const text = e.target.result.trim();
        const lines = text.split(/\r?\n/).filter(Boolean);
        if (lines.length === 0) return;
        const headers = lines[0].split(',').map(h => h.trim());
        const rows = lines.slice(1).map(r => r.split(',').map(c => c.trim()));
        const preview = { headers, rows };

        if (who === 'admin') {
            storage.csvAdmin = preview;
            const el = document.getElementById('csvPreview');
            if (el) el.innerHTML = formatCSVPreview(preview);
        } else if (who.startsWith('school')) {
            // schoolPrincipal / schoolAdmin
            storage.csvSchool = preview;
            let elId = 'csvPreviewSchoolAdmin';
            if (who === 'schoolPrincipal') elId = 'csvPreviewSchoolPrincipal';
            const el = document.getElementById(elId);
            if (el) el.innerHTML = formatCSVPreview(preview);
        }
        parseCSVIntoTimetable(preview);
    };
    reader.readAsText(file);
}

function formatCSVPreview(preview) {
    let html = '<table><tr>' + preview.headers.map(h => `<th>${h}</th>`).join('') + '</tr>';
    for (let i = 0; i < Math.min(preview.rows.length, 6); i++) {
        html += '<tr>' + preview.rows[i].map(c => `<td>${c}</td>`).join('') + '</tr>';
    }
    html += '</table>';
    return html;
}

function parseCSVIntoTimetable(preview) {
    for (const r of preview.rows) {
        const map = {};
        preview.headers.forEach((h, i) => map[h.toLowerCase()] = (r[i] || '').trim());
        const section = map.section || 'A';
        if (!storage.generated[section]) storage.generated[section] = {};
        const day = (map.day || 'Mon');
        if (!storage.generated[section][day]) storage.generated[section][day] = [];
        storage.generated[section][day].push({
            time: map.time || '9:00',
            subject: map.subject || 'Unknown',
            faculty: map.faculty || 'TBD',
            duration: parseInt(map.duration) || storage.settings.lectureDuration
        });
    }
}

function saveClassroomSettings() {
    const ld = parseInt(document.getElementById('lectureDuration').value) || storage.settings.lectureDuration;
    const lab = parseInt(document.getElementById('labDuration').value) || storage.settings.labDuration;
    const lunch = parseInt(document.getElementById('lunchDuration').value) || storage.settings.lunchDuration;
    const sec = parseInt(document.getElementById('noOfSections').value) || storage.settings.noOfSections;
    storage.settings = { lectureDuration: ld, labDuration: lab, lunchDuration: lunch, noOfSections: sec };
    alert('Settings saved.');
}

function saveSchoolSettings() {
    const ld = parseInt(document.getElementById('schoolLectureDuration').value) || storage.schoolSettings.lectureDuration;
    const lunch = parseInt(document.getElementById('schoolLunchDuration').value) || storage.schoolSettings.lunchDuration;
    storage.schoolSettings = { lectureDuration: ld, lunchDuration: lunch };
    alert('School settings saved.');
}

// GENERATE TIMETABLE (admin button)
function generateTimetable(section = 'A') {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const times = ['9:00', '10:00', '11:00', '12:00', '1:00'];
    const body = [];
    for (const d of days) {
        const row = [];
        if (storage.generated[section] && storage.generated[section][d]) {
            const slots = times.map(t => {
                const found = storage.generated[section][d].find(x => x.time === t);
                return found ? `${found.subject} (${found.faculty})` : 'Free';
            });
            row.push(`<td class="p-3 font-semibold">${d}</td>` + slots.map(s => `<td class="p-3">${s}</td>`).join(''));
        } else {
            const sample = {
                Mon: ['Math', 'DBMS', 'AI', 'Free', 'Lab'],
                Tue: ['Physics', 'Networks', 'Free', 'Free', 'Lab'],
                Wed: ['Chemistry', 'DS', 'OS', 'Free', 'Lab'],
                Thu: ['Free', 'Programming', 'Maths', 'AI', 'Free'],
                Fri: ['DBMS', 'Networks', 'OS', 'Free', 'Lab'],
                Sat: ['Free', 'Free', 'Free', 'Free', 'Free']
            };
            const slots = sample[d] || ['Free', 'Free', 'Free', 'Free', 'Free'];
            row.push(`<td class="p-3 font-semibold">${d}</td>` + slots.map(s => `<td class="p-3">${s} (${section})</td>`).join(''));
        }
        body.push(`<tr>${row.join('')}</tr>`);
    }
    const tbody = document.getElementById('timetableBody');
    if (tbody) tbody.innerHTML = body.join('');
    storage.generated[section] = storage.generated[section] || {};
    for (const d of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) if (!storage.generated[section][d]) storage.generated[section][d] = [];
    showPage('timetable');
}

function generateAlternate() {
    const html = `
      <tr><td class="p-3 font-semibold">Tue</td><td class="p-3">OS (Alt)</td><td class="p-3">Networks (Alt)</td><td class="p-3">Free</td><td class="p-3">Lab (Alt)</td><td class="p-3">Free</td></tr>
      <tr><td class="p-3 font-semibold">Thu</td><td class="p-3">Free</td><td class="p-3">Programming (Alt)</td><td class="p-3">Maths (Alt)</td><td class="p-3">AI (Alt)</td><td class="p-3">Free</td></tr>
    `;
    const tbody = document.getElementById('timetableBody');
    if (tbody) tbody.innerHTML = html;
    showPage('timetable');
}

// FACULTY TIMETABLE RENDER (Mon-Sat)
function renderFacultyTimetable() {
    const sem = document.getElementById('facultySemester').value;
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const mapBySem = {
        Sem1: {
            Mon: ['Math', 'DBMS', 'AI', 'Free', 'Lab'],
            Tue: ['Physics', 'Networks', 'Free', 'Free', 'Lab'],
            Wed: ['Chem', 'DS', 'OS', 'Free', 'Lab'],
            Thu: ['Free', 'Programming', 'Maths', 'AI', 'Free'],
            Fri: ['DBMS', 'Networks', 'OS', 'Free', 'Lab'],
            Sat: ['Free', 'Free', 'Free', 'Free', 'Free']
        },
        Sem2: {
            Mon: ['DS', 'OS', 'AI', 'Free', 'Lab'],
            Tue: ['Math', 'DBMS', 'Networks', 'Free', 'Lab'],
            Wed: ['Chem', 'Prog', 'OS', 'Free', 'Lab'],
            Thu: ['Free', 'Free', 'Maths', 'AI', 'Free'],
            Fri: ['DBMS', 'Networks', 'Free', 'Free', 'Lab'],
            Sat: ['Free', 'Free', 'Free', 'Free', 'Free']
        },
        Sem3: {},
        Sem4: {}
    };
    const dataset = mapBySem[sem] || mapBySem['Sem1'];
    const rows = days.map(d => {
        const slots = (dataset[d] || ['Free', 'Free', 'Free', 'Free', 'Free']).map(s => `<td>${s}</td>`).join('');
        return `<tr><td class="p-2 font-semibold">${d}</td>${slots}</tr>`;
    }).join('');
    const body = document.getElementById('facultyTimetableBody');
    if (body) body.innerHTML = rows;
}

// ENGAGEMENT functions
function viewLecturesForDay() {
    const day = document.getElementById('engageDay').value;
    const table = document.getElementById('facultyTimetableBody');
    if (!table || !table.innerText.trim()) renderFacultyTimetable();
    const rows = document.querySelectorAll('#facultyTimetableBody tr');
    let out = '';
    rows.forEach(r => {
        if (r.children[0].innerText.trim() === day) {
            const slots = Array.from(r.children).slice(1).map((c, i) => `${['9:00', '10:00', '11:00', '12:00', '1:00'][i]} - ${c.innerText}`);
            out = `<strong>${day} lectures:</strong><br>${slots.join('<br>')}`;
        }
    });
    document.getElementById('engageOutput').innerHTML = out || 'No lectures found for selected day.';
}

function checkWhosFree() {
    const day = document.getElementById('engageDay').value;
    const freeList = [];
    for (const section in storage.generated) {
        const dayArr = storage.generated[section][day] || [];
        if (dayArr.length === 0) {
            freeList.push(`Section ${section} — (entire day free / no schedule uploaded)`);
        } else {
            dayArr.forEach(slot => {
                if (!slot.subject || slot.subject.toLowerCase().includes('free')) freeList.push(`${slot.faculty || 'Unknown'} (Section ${section}) - ${slot.time}`);
            });
        }
    }
    const tableRows = document.querySelectorAll('#facultyTimetableBody tr');
    tableRows.forEach(tr => {
        if (tr.children[0].innerText.trim() === day) {
            Array.from(tr.children).slice(1).forEach((td, i) => {
                if (td.innerText.toLowerCase().includes('free')) freeList.push(`Your slot ${['9:00', '10:00', '11:00', '12:00', '1:00'][i]} - You are free`);
            });
        }
    });
    document.getElementById('engageOutput').innerHTML = freeList.length ? `<strong>Free / available:</strong><br>${freeList.join('<br>')}` : 'No free slots found.';
}

function informAdmin() {
    const who = document.getElementById('facultyUser').value || 'Faculty';
    const day = document.getElementById('engageDay').value;
    const message = `${who} informed admin about engagement on ${day} at ${new Date().toLocaleString()}`;
    const logEl = document.getElementById('absentLog');
    if (logEl) logEl.innerHTML = (logEl.innerHTML === 'No absences yet.' ? '' : logEl.innerHTML + '<br>') + `<div style="background:#f3f4f6;padding:.5rem;border-radius:.5rem;margin-top:.25rem">${message}</div>`;
    document.getElementById('engageOutput').innerHTML = 'Admin informed. Message logged.';
}

// For "View All Timetables" (director / principal)
function showAllTimetables() {
    const container = document.getElementById('allTimetablesContainer');
    let html = '';
    for (const section in storage.generated) {
        html += `<div class="card" style="margin-bottom:1rem"><h4 class="font-semibold">Section ${section}</h4>`;
        const days = storage.generated[section];
        for (const d in days) {
            html += `<div><strong>${d}:</strong> ${days[d].map(x => `${x.time} - ${x.subject} (${x.faculty || 'TBD'})`).join(', ') || 'No schedule'}</div>`;
        }
        html += `</div>`;
    }
    if (!html) html = '<div class="small">No timetables generated yet.</div>';
    if (container) container.innerHTML = html;
    showPage('timetableAll');
}

// Initialize some storage sample for demo (so check who's free etc. has some data)
(function initDemoData() {
    storage.generated['A'] = storage.generated['A'] || {};
    storage.generated['A']['Mon'] = [
        { time: '9:00', subject: 'Math', faculty: 'Dr. Rao', duration: 45 },
        { time: '10:00', subject: 'DBMS', faculty: 'Prof. Sharma', duration: 45 },
        { time: '12:00', subject: 'Lab', faculty: 'Lab Incharge', duration: 90 }
    ];
    storage.generated['A']['Tue'] = [
        { time: '9:00', subject: 'Physics', faculty: 'Dr. Gupta', duration: 45 },
        { time: '10:00', subject: 'Networks', faculty: 'Prof. Jain', duration: 45 },
        { time: '11:00', subject: 'Free', faculty: '', duration: 0 }
    ];
})();

// expose a few functions globally for inline onclick handlers
window.previewCSV = previewCSV;
window.generateTimetable = generateTimetable;
window.generateAlternate = generateAlternate;
window.showPage = showPage;
window.showDashboard = showDashboard;
window.showDeptLogin = showDeptLogin;
window.showAllTimetables = showAllTimetables;
window.validateAndShowDept = validateAndShowDept;
window.handleDepartmentChange = handleDepartmentChange;