// =========================================================
// CONFIGURACIÓN DE EMAILJS (Reemplaza con tus claves reales)
// =========================================================
const EMAILJS_CONFIG = {
    PUBLIC_KEY: "xFfspmRD_yC69xi-T",
    SERVICE_ID: "service_99pf1eb",
    TEMPLATE_ID: "template_m7ksxw7"
};

// Inicializar EmailJS
if (typeof emailjs !== "undefined") {
    emailjs.init({ publicKey: EMAILJS_CONFIG.PUBLIC_KEY });
}

// =========================================================
// ESTADO INICIAL Y PERSISTENCIA
// =========================================================
const DEFAULT_EMPLOYEES = [
    {
        dni: "74859612",
        name: "Carlos Mendoza",
        area: "Producción",
        hours: 10,
        entryTime: "08:00",
        exitTime: "18:00",
        arrivalTime: null,
        status: "Pendiente"
    },
    {
        dni: "45128963",
        name: "Lucía Fernández",
        area: "Atención al Cliente",
        hours: 8,
        entryTime: "09:00",
        exitTime: "17:00",
        arrivalTime: null,
        status: "Pendiente"
    }
];

let employees = JSON.parse(localStorage.getItem("asiscorp_employees")) || DEFAULT_EMPLOYEES;
let notifications = JSON.parse(localStorage.getItem("asiscorp_notifications")) || [];
let bossEmail = localStorage.getItem("asiscorp_boss_email") || "";
const QR_SESSION_TOKEN = "ASISCORP-ACCESS-2026";

// =========================================================
// GESTIÓN DEL CORREO DEL JEFE
// =========================================================
const bossEmailInput = document.getElementById("boss-email-input");
const bossEmailStatus = document.getElementById("boss-email-status");

function updateBossEmailUI() {
    if (bossEmail) {
        bossEmailInput.value = bossEmail;
        bossEmailStatus.textContent = `✅ Alertas activas enviándose a: ${bossEmail}`;
        bossEmailStatus.style.color = "#059669";
    } else {
        bossEmailStatus.textContent = "⚠️ Guarda el correo del Jefe para recibir alertas por email.";
        bossEmailStatus.style.color = "#d97706";
    }
}

document.getElementById("form-boss-email").addEventListener("submit", (e) => {
    e.preventDefault();
    bossEmail = bossEmailInput.value.trim();
    localStorage.setItem("asiscorp_boss_email", bossEmail);
    updateBossEmailUI();
});

// Función que envía el correo mediante EmailJS
async function sendEmailToBoss(notifData, employeeData) {
    if (!bossEmail) return "Sin correo configurado";
    if (EMAILJS_CONFIG.PUBLIC_KEY === "xFfspmRD_yC69xi-T") {
        console.warn("Configura tus claves de EmailJS para enviar correos reales.");
        return "Modo simulación (Faltan claves EmailJS)";
    }

    const templateParams = {
        boss_email: bossEmail,
        subject: notifData.title,
        employee_name: employeeData.name,
        employee_dni: employeeData.dni,
        employee_area: employeeData.area,
        message: notifData.message,
        timestamp: notifData.timestamp
    };

    try {
        await emailjs.send(
            EMAILJS_CONFIG.SERVICE_ID,
            EMAILJS_CONFIG.TEMPLATE_ID,
            templateParams
        );
        return `Correo enviado a ${bossEmail}`;
    } catch (error) {
        console.error("Error enviando correo:", error);
        return "Error al enviar correo";
    }
}

// =========================================================
// UTILIDADES DE TIEMPO Y CÁLCULO DE JORNADA
// =========================================================
function getHoursByArea(area) {
    return area === "Producción" ? 10 : 8;
}

function calculateExitTime(entryTimeStr, durationHours) {
    const [hours, minutes] = entryTimeStr.split(":").map(Number);
    const totalHours = (hours + durationHours) % 24;
    return `${String(totalHours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function timeToMinutes(timeStr) {
    const [h, m] = timeStr.split(":").map(Number);
    return h * 60 + m;
}

function getCurrentTimeFormatted() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function saveState() {
    localStorage.setItem("asiscorp_employees", JSON.stringify(employees));
    localStorage.setItem("asiscorp_notifications", JSON.stringify(notifications));
}

// =========================================================
// RELOJ Y NAVEGACIÓN
// =========================================================
function updateClock() {
    document.getElementById("live-clock").textContent = new Date().toLocaleTimeString("es-PE");
}
setInterval(updateClock, 1000);
updateClock();

function switchView(targetId) {
    document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
    document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active"));

    document.getElementById(targetId).classList.add("active");
    document.querySelector(`.tab-btn[data-target="${targetId}"]`).classList.add("active");

    if (targetId === "view-checkin") checkQrUnlockStatus();
}

document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.dataset.target));
});
document.getElementById("btn-go-to-qr").addEventListener("click", () => switchView("view-qr"));

// =========================================================
// CÓDIGO QR Y DESBLOQUEO DE TERMINAL
// =========================================================
function initQR() {
    const qrContainer = document.getElementById("qrcode");
    qrContainer.innerHTML = "";
    const activationUrl = `${window.location.origin}${window.location.pathname}?qr_token=${QR_SESSION_TOKEN}`;
    
    new QRCode(qrContainer, {
        text: activationUrl,
        width: 190,
        height: 190,
        colorDark: "#0f172a",
        colorLight: "#ffffff"
    });

    document.getElementById("qr-token-display").textContent = QR_SESSION_TOKEN;

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("qr_token") === QR_SESSION_TOKEN) {
        sessionStorage.setItem("qr_unlocked", "true");
        switchView("view-checkin");
    }
}

function checkQrUnlockStatus() {
    const isUnlocked = sessionStorage.getItem("qr_unlocked") === "true";
    const lockedDiv = document.getElementById("checkin-locked");
    const unlockedDiv = document.getElementById("checkin-unlocked");
    const lockBadge = document.getElementById("lock-badge");

    if (isUnlocked) {
        lockedDiv.classList.add("hidden");
        unlockedDiv.classList.remove("hidden");
        lockBadge.textContent = "🔓";
        document.getElementById("checkin-custom-time").value = getCurrentTimeFormatted();
    } else {
        lockedDiv.classList.remove("hidden");
        unlockedDiv.classList.add("hidden");
        lockBadge.textContent = "🔒";
    }
}

document.getElementById("btn-simulate-scan").addEventListener("click", () => {
    sessionStorage.setItem("qr_unlocked", "true");
    switchView("view-checkin");
});

document.getElementById("btn-lock-session").addEventListener("click", () => {
    sessionStorage.removeItem("qr_unlocked");
    document.getElementById("checkin-receipt").classList.add("hidden");
    checkQrUnlockStatus();
});

// =========================================================
// REGISTRO DE EMPLEADOS
// =========================================================
const areaSelect = document.getElementById("emp-area");
const entryInput = document.getElementById("emp-entry-time");
const previewBox = document.getElementById("schedule-preview");

function updateSchedulePreview() {
    const area = areaSelect.value;
    const entry = entryInput.value;
    if (!area || !entry) {
        previewBox.textContent = "Selecciona un área para ver el cálculo de jornada.";
        return;
    }
    const hours = getHoursByArea(area);
    const exit = calculateExitTime(entry, hours);
    previewBox.innerHTML = `Área <strong>${area}</strong>: Jornada de <strong>${hours} horas</strong>. Ingreso: <strong>${entry}</strong> → Salida: <strong>${exit}</strong>.`;
}

areaSelect.addEventListener("change", updateSchedulePreview);
entryInput.addEventListener("change", updateSchedulePreview);

document.getElementById("form-register-user").addEventListener("submit", (e) => {
    e.preventDefault();
    const dni = document.getElementById("emp-dni").value.trim();
    const name = document.getElementById("emp-name").value.trim();
    const area = areaSelect.value;
    const entryTime = entryInput.value;

    if (employees.some(emp => emp.dni === dni)) {
        alert("Ya existe un empleado registrado con ese DNI.");
        return;
    }

    const hours = getHoursByArea(area);
    const exitTime = calculateExitTime(entryTime, hours);

    employees.push({
        dni,
        name,
        area,
        hours,
        entryTime,
        exitTime,
        arrivalTime: null,
        status: "Pendiente"
    });

    saveState();
    renderEmployeesTable();
    e.target.reset();
    previewBox.textContent = "Empleado registrado correctamente.";
});

// =========================================================
// MARCACIÓN DE ASISTENCIA Y NOTIFICACIÓN POR EMAIL
// =========================================================
async function pushBossNotification(type, title, message, employeeObj) {
    const notif = {
        id: Date.now() + Math.random(),
        type,
        title,
        message,
        timestamp: new Date().toLocaleTimeString("es-PE"),
        emailStatus: "Enviando correo..."
    };

    notifications.unshift(notif);
    saveState();
    renderNotifications();

    // Enviar el correo electrónico al Jefe y actualizar estado
    const resultStatus = await sendEmailToBoss(notif, employeeObj);
    notif.emailStatus = resultStatus;
    saveState();
    renderNotifications();
}

document.getElementById("form-mark-attendance").addEventListener("submit", async (e) => {
    e.preventDefault();
    const dni = document.getElementById("checkin-dni").value.trim();
    const arrivalTime = document.getElementById("checkin-custom-time").value;
    const receipt = document.getElementById("checkin-receipt");

    const employee = employees.find(emp => emp.dni === dni);
    if (!employee) {
        alert("DNI no encontrado. El usuario debe registrarse primero en el panel.");
        return;
    }

    const scheduledMin = timeToMinutes(employee.entryTime);
    const arrivalMin = timeToMinutes(arrivalTime);
    const diffMinutes = arrivalMin - scheduledMin;

    const isLate = diffMinutes > 5;
    employee.arrivalTime = arrivalTime;
    employee.status = isLate ? "Tardanza" : "Puntual";
    employee.exitTime = calculateExitTime(arrivalTime, employee.hours);

    if (isLate) {
        await pushBossNotification(
            "tardanza",
            `⚠️ Tardanza Detectada: ${employee.name}`,
            `Área: ${employee.area}. Debía ingresar a las ${employee.entryTime} y marcó a las ${arrivalTime} (${diffMinutes} min tarde).`,
            employee
        );
    }

    saveState();
    renderEmployeesTable();

    receipt.classList.remove("hidden");
    receipt.innerHTML = `
        <strong>✅ Asistencia Registrada</strong><br>
        Empleado: <strong>${employee.name}</strong> (${employee.area})<br>
        Hora de Llegada: <strong>${arrivalTime}</strong> (${employee.status})<br>
        Jornada Asignada: <strong>${employee.hours} horas</strong><br>
        Hora de Salida Programada: <strong>${employee.exitTime}</strong>
        ${isLate ? `<br><span style='color:#b45309'>Se notificó por correo al Jefe (${bossEmail || "correo no configurado"}).</span>` : ""}
    `;
});

// Verificación de empleados que NO llegaron a su turno
async function verifyMissingEmployees(isManual = false) {
    const nowMinutes = timeToMinutes(getCurrentTimeFormatted());
    let newAbsences = 0;

    for (const emp of employees) {
        if (!emp.arrivalTime && emp.status !== "Falta") {
            const entryMinutes = timeToMinutes(emp.entryTime);
            if (nowMinutes > entryMinutes || isManual) {
                emp.status = "Falta";
                newAbsences++;
                await pushBossNotification(
                    "falta",
                    `🚨 Alerta de Inasistencia: ${emp.name}`,
                    `El usuario (DNI: ${emp.dni}) del área de ${emp.area} NO registró su asistencia para su turno de las ${emp.entryTime}.`,
                    emp
                );
            }
        }
    }

    if (newAbsences > 0) {
        saveState();
        renderEmployeesTable();
    } else if (isManual) {
        alert("Todos los empleados pendientes ya fueron notificados o están dentro de su horario.");
    }
}

document.getElementById("btn-verify-absences").addEventListener("click", () => {
    verifyMissingEmployees(true);
});

// =========================================================
// RENDERIZADO
// =========================================================
function renderEmployeesTable() {
    const tbody = document.getElementById("employees-table-body");
    tbody.innerHTML = "";

    employees.forEach(emp => {
        let badgeClass = "badge-pending";
        if (emp.status === "Puntual") badgeClass = "badge-ok";
        if (emp.status === "Tardanza") badgeClass = "badge-late";
        if (emp.status === "Falta") badgeClass = "badge-absent";

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${emp.dni}</strong></td>
            <td>${emp.name}</td>
            <td>${emp.area}</td>
            <td>${emp.hours} hrs</td>
            <td>${emp.entryTime} - ${emp.exitTime}</td>
            <td>${emp.arrivalTime ? emp.arrivalTime : "—"}</td>
            <td><span class="badge ${badgeClass}">${emp.status}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

function renderNotifications() {
    const container = document.getElementById("boss-notifications");
    container.innerHTML = "";

    if (notifications.length === 0) {
        container.innerHTML = `<div class="alert-item empty">Sin novedades. Todo el personal al día.</div>`;
        return;
    }

    notifications.forEach(notif => {
        const div = document.createElement("div");
        div.className = `alert-item ${notif.type}`;
        div.innerHTML = `
            <strong>${notif.title}</strong>
            <p>${notif.message}</p>
            <span class="alert-time">Hora: ${notif.timestamp}</span>
            <span class="email-badge">✉️ ${notif.emailStatus}</span>
        `;
        container.appendChild(div);
    });
}

// =========================================================
// INICIALIZACIÓN
// =========================================================
updateBossEmailUI();
initQR();
renderEmployeesTable();
renderNotifications();
checkQrUnlockStatus();
setInterval(() => verifyMissingEmployees(false), 60000);