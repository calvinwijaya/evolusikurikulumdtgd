'use strict';

const container = document.getElementById('curriculum-container');
const loadingSpinner = document.getElementById('loading-spinner');
const mainControls = document.getElementById('main-controls');

let allCourses = [];
let selectedKodeMK = null;
let activeYears = [];

document.addEventListener('DOMContentLoaded', loadAndRenderData);

async function loadAndRenderData() {
    loadingSpinner.classList.remove('d-none');
    container.classList.add('d-none');
    mainControls.classList.add('d-none');

    const SHEET_ID = "17rst_9duXOdPl_YbBb_xL1rjEXncNlof7bfvRtct3WA";
    const API_KEY = "AIzaSyA3Pgj8HMdb4ak9jToAiTQV0XFdmgvoYPI";
    const expectedSheets = ['2016', '2021', '2026'];

    let combinedCourses = [];

    try {
        for (const sheetName of expectedSheets) {
            const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${encodeURIComponent(sheetName)}?key=${API_KEY}`;
            const res = await fetch(url);
            const data = await res.json();

            if (!data.values || data.values.length < 2) {
                console.warn(`Sheet "${sheetName}" kosong atau tidak ditemukan.`);
                continue;
            }

            // Extract header and rows
            const [header, ...rows] = data.values;
            const courses = rows.map(row => {
                const course = {};
                header.forEach((h, i) => {
                    course[h.trim()] = row[i] || "";
                });
                return course;
            });

            const coursesWithCurriculum = courses.map(course => ({
                ...course,
                curriculum: parseInt(sheetName, 10)
            }));

            combinedCourses.push(...coursesWithCurriculum);
        }

        allCourses = combinedCourses;

        if (allCourses.length > 0 && 'Kode MK' in allCourses[0]) {
            renderCurriculum();
            container.classList.remove('d-none');
            mainControls.classList.remove('d-none');
        } else {
            showError("Error: Data kosong atau tidak memiliki kolom <strong>Kode MK</strong>.");
        }

    } catch (error) {
        console.error("Gagal memuat data dari Google Sheets:", error);
        showError(`Tidak dapat memuat data dari Google Sheets.<br>
                   Pastikan Spreadsheet dengan ID <strong>${SHEET_ID}</strong> memiliki sheets: 2016, 2021, 2026 dan diatur untuk akses publik.`);
    } finally {
        loadingSpinner.classList.add('d-none');
    }
}

function showError(message) {
    container.innerHTML = `<div class="col-12"><div class="alert alert-danger" role="alert">${message}</div></div>`;
    container.classList.remove('d-none');
}

function handleCourseClick(kodeMK) {
    selectedKodeMK = selectedKodeMK === kodeMK ? null : kodeMK;
    updateHighlights();
}

function updateHighlights() {
    document.querySelectorAll('.course-card').forEach(card => {
        const isSelected = card.dataset.kodeMk === selectedKodeMK;
        card.classList.toggle('selected', isSelected);
        const note = card.querySelector('.course-note');
        if (note) note.style.display = isSelected ? 'block' : 'none';
    });
}

function renderCurriculum() {
    container.innerHTML = '';
    mainControls.innerHTML = '';
    if (allCourses.length === 0) return;

    const curriculumYears = [...new Set(allCourses.map(c => c.curriculum))].sort();

    // Render filter buttons
    curriculumYears.forEach(year => {
        const btn = document.createElement('button');
        btn.className = 'curriculum-btn';
        btn.textContent = year;
        btn.onclick = () => toggleCurriculum(year, btn);
        mainControls.appendChild(btn);
    });

    const showAllBtn = document.createElement('button');
    showAllBtn.className = 'curriculum-btn';
    showAllBtn.textContent = 'Show All';
    showAllBtn.onclick = () => showAllCurriculums();
    mainControls.appendChild(showAllBtn);

    // Render by semester rows
    const semesters = [1, 2, 3, 4, 5, 6, 7, 8, 'Pilihan Gasal', 'Pilihan Genap'];

    semesters.forEach(semester => {
        const semesterRow = document.createElement('div');
        semesterRow.className = 'semester-row';

        const semesterTitle = document.createElement('div');
        semesterTitle.className = 'semester-title';
        semesterTitle.textContent = typeof semester === 'number' ? `Semester ${semester}` : semester;
        semesterRow.appendChild(semesterTitle);

        curriculumYears.forEach(year => {
            const yearCourses = allCourses.filter(c => c.curriculum === year);
            const semesterCourses = yearCourses.filter(
                c => String(c.Semester).toLowerCase() === String(semester).toLowerCase()
            );

            const colDiv = document.createElement('div');
            colDiv.className = `curriculum-column semester-col`;
            colDiv.id = `curriculum-${year}-${semester}`;
            colDiv.dataset.year = year;

            const header = document.createElement('h2');
            header.className = 'text-center mb-3';
            header.textContent = `Kurikulum ${year}`;
            colDiv.appendChild(header);

            if (semesterCourses.length > 0) {
                const totalCredits = semesterCourses.reduce((sum, c) => sum + (Number(c.SKS) || 0), 0);
                const totalLabel = document.createElement('div');
                totalLabel.className = 'total-credits mb-2';
                totalLabel.textContent = `${totalCredits} SKS`;
                colDiv.appendChild(totalLabel);

                semesterCourses.forEach(course => {
                    const card = document.createElement('div');
                    card.className = 'course-card';
                    card.dataset.kodeMk = course['Kode MK'];

                    const creditBadge = course.SKS ? `<span class="credit-badge">${course.SKS} SKS</span>` : '';
                    const linkIcon = course['Link RPKPS']
                        ? `<a href="${course['Link RPKPS']}" target="_blank" class="link-icon" onclick="event.stopPropagation()">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor"
                            class="bi bi-box-arrow-up-right" viewBox="0 0 16 16">
                            <path fill-rule="evenodd"
                                d="M8.636 3.5a.5.5 0 0 0-.5-.5H1.5A1.5 1.5 0 0 0 0 4.5v10A1.5 1.5 0 0 0 1.5 16h10a1.5 1.5 0 0 0 1.5-1.5V7.864a.5.5 0 0 0-1 0V14.5a.5.5 0 0 1-.5.5h-10a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h6.636a.5.5 0 0 0 .5-.5z"/>
                            <path fill-rule="evenodd"
                                d="M16 .5a.5.5 0 0 0-.5-.5h-5a.5.5 0 0 0 0 1h3.793L6.146 9.146a.5.5 0 1 0 .708.708L15 1.707V5.5a.5.5 0 0 0 1 0v-5z"/>
                            </svg></a>`
                        : '';
                    const noteHTML = course.Catatan ? `<div class="course-note">${course.Catatan}</div>` : '';

                    card.innerHTML = `
                        <div class="course-header">
                            <div class="course-name">${course['Nama MK']}</div>
                            ${creditBadge}
                            ${linkIcon}
                        </div>
                        ${noteHTML}
                    `;
                    card.addEventListener('click', () => handleCourseClick(course['Kode MK']));
                    colDiv.appendChild(card);
                });
            } else {
                colDiv.innerHTML += `<p class="text-muted fst-italic text-center mt-4">Tidak ada mata kuliah.</p>`;
            }

            semesterRow.appendChild(colDiv);
        });

        container.appendChild(semesterRow);
    });

    updateHighlights();
}

function toggleCurriculum(year, btn) {
    const isActive = btn.classList.toggle('active');
    if (isActive) {
        if (!activeYears.includes(year)) activeYears.push(year);
    } else {
        activeYears = activeYears.filter(y => y !== year);
    }

    document.querySelectorAll('.semester-col').forEach(col => {
        const colYear = parseInt(col.dataset.year, 10);
        col.style.display = activeYears.length === 0 || activeYears.includes(colYear) ? '' : 'none';
    });
}

function showAllCurriculums() {
    document.querySelectorAll('.semester-col').forEach(c => c.style.display = '');
    document.querySelectorAll('.curriculum-btn').forEach(b => b.classList.add('active'));
    activeYears = [2016, 2021, 2026];
}
