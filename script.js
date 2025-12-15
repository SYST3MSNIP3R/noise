// Sample data for demonstration
const sampleFines = [
    {
        id: 1,
        vehicleNumber: 'MH12AB1234',
        vehicleType: 'car',
        time: new Date('2025-09-28T10:15:00'),
        violation: 'Excessive Noise',
        amount: 1000,
        status: 'pending'
    },
    {
        id: 2,
        vehicleNumber: 'KA01CD5678',
        vehicleType: 'bike',
        time: new Date('2025-09-28T09:30:00'),
        violation: 'Modified Exhaust',
        amount: 2000,
        status: 'paid'
    },
    {
        id: 3,
        vehicleNumber: 'DL04EF9012',
        vehicleType: 'truck',
        time: new Date('2025-09-27T14:45:00'),
        violation: 'Horn Violation',
        amount: 1500,
        status: 'overdue'
    }
];

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const startBtn = document.getElementById('startBtn');
    const stopBtn = document.getElementById('stopBtn');
    const statusIndicator = document.querySelector('.status-indicator');
    const statusText = statusIndicator.querySelector('span');
    const pulse = statusIndicator.querySelector('.pulse');
    const progressBars = document.querySelectorAll('.progress');
    const percentages = document.querySelectorAll('.percentage');
    
    // Canvas setup for audio visualization
    const canvas = document.getElementById('audioVisualizer');
    const canvasCtx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    canvasCtx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Audio context and variables
    let audioContext;
    let analyser;
    let dataArray;
    let animationId;
    let isListening = false;

    // Initialize the application
    function init() {
        setupEventListeners();
        drawVisualizer();
    }

    // Set up event listeners
    function setupEventListeners() {
        startBtn.addEventListener('click', startListening);
        stopBtn.addEventListener('click', stopListening);
        
        // Handle window resize
        window.addEventListener('resize', () => {
            canvas.width = canvas.offsetWidth * window.devicePixelRatio;
            canvas.height = canvas.offsetHeight * window.devicePixelRatio;
            canvasCtx.scale(window.devicePixelRatio, window.devicePixelRatio);
        });
    }

    // Start listening to microphone
    async function startListening() {
        if (isListening) return;
        
        try {
            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            // Create audio context
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            analyser = audioContext.createAnalyser();
            const source = audioContext.createMediaStreamSource(stream);
            source.connect(analyser);
            
            // Configure analyser
            analyser.fftSize = 256;
            const bufferLength = analyser.frequencyBinCount;
            dataArray = new Uint8Array(bufferLength);
            
            // Update UI
            isListening = true;
            startBtn.disabled = true;
            stopBtn.disabled = false;
            pulse.classList.add('active');
            statusText.textContent = 'Listening...';
            
            // Start visualization
            drawVisualizer();
            
            // Simulate detection (in a real app, this would be connected to your ML model)
            simulateDetection();
            
        } catch (error) {
            console.error('Error accessing microphone:', error);
            alert('Could not access microphone. Please ensure you have granted microphone permissions.');
            stopListening();
        }
    }

    // Stop listening to microphone
    function stopListening() {
        if (!isListening) return;
        
        // Stop all audio tracks
        if (audioContext) {
            audioContext.close();
            audioContext = null;
        }
        
        // Stop animation
        if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
        
        // Reset UI
        isListening = false;
        startBtn.disabled = false;
        stopBtn.disabled = true;
        pulse.classList.remove('active');
        statusText.textContent = 'Ready';
        
        // Clear visualization
        clearCanvas();
    }

    // Draw audio visualization
    function drawVisualizer() {
        if (!isListening) {
            // Draw idle state
            clearCanvas();
            drawIdleState();
            // Send idle state to background
            updateBackgroundNoiseLevel(0);
            animationId = requestAnimationFrame(drawVisualizer);
            return;
        }
        
        // Get frequency data
        analyser.getByteFrequencyData(dataArray);
        
        // Calculate average noise level for background interaction
        const averageLevel = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
        const normalizedLevel = (averageLevel / 255) * 100;
        
        // Update noise level display
        updateNoiseDisplay(normalizedLevel);
        
        // Send noise level to background
        updateBackgroundNoiseLevel(normalizedLevel);
        
        // Clear canvas
        clearCanvas();
        
        // Draw frequency bars
        const barWidth = canvas.width / dataArray.length * 0.8;
        let x = 0;
        
        for (let i = 0; i < dataArray.length; i++) {
            const barHeight = dataArray[i] / 255 * canvas.height;
            
            // Create gradient based on noise level
            const gradient = canvasCtx.createLinearGradient(0, canvas.height, 0, canvas.height - barHeight);
            if (normalizedLevel > 70) {
                gradient.addColorStop(0, '#ff6b6b');
                gradient.addColorStop(1, '#ff8e8e');
            } else if (normalizedLevel > 40) {
                gradient.addColorStop(0, '#ffc107');
                gradient.addColorStop(1, '#ffed4e');
            } else {
                gradient.addColorStop(0, '#4a6fa5');
                gradient.addColorStop(1, '#88b7d5');
            }
            
            // Draw bar
            canvasCtx.fillStyle = gradient;
            canvasCtx.fillRect(
                x, 
                canvas.height - barHeight, 
                barWidth * 0.8, 
                barHeight
            );
            
            x += barWidth + 1;
        }
        
        // Continue animation
        animationId = requestAnimationFrame(drawVisualizer);
    }
    
    // Update noise level display
    function updateNoiseDisplay(level) {
        const noiseLevel = document.getElementById('noiseLevel');
        const noiseFill = document.getElementById('noiseFill');
        
        if (noiseLevel) {
            noiseLevel.textContent = Math.round(level);
        }
        
        if (noiseFill) {
            noiseFill.style.width = `${level}%`;
        }
    }
    
    // Send noise level updates to background
    function updateBackgroundNoiseLevel(level) {
        // Dispatch custom event for background to listen to
        const event = new CustomEvent('noiseLevelUpdate', {
            detail: { level: level }
        });
        document.dispatchEvent(event);
    }
    
    // Clear the canvas
    function clearCanvas() {
        canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
    }
    
    // Draw idle state (when not listening)
    function drawIdleState() {
        const centerX = canvas.width / 2 / window.devicePixelRatio;
        const centerY = canvas.height / 2 / window.devicePixelRatio;
        const radius = 30;
        
        // Draw microphone icon
        canvasCtx.save();
        canvasCtx.scale(window.devicePixelRatio, window.devicePixelRatio);
        
        canvasCtx.beginPath();
        canvasCtx.arc(centerX, centerY - 10, radius, 0, Math.PI * 2);
        canvasCtx.strokeStyle = '#e0e0e0';
        canvasCtx.lineWidth = 4;
        canvasCtx.stroke();
        
        // Draw microphone stand
        canvasCtx.beginPath();
        canvasCtx.moveTo(centerX, centerY - 10 + radius);
        canvasCtx.lineTo(centerX, centerY - 10 + radius * 2);
        canvasCtx.stroke();
        
        // Draw base
        canvasCtx.beginPath();
        canvasCtx.moveTo(centerX - 20, centerY - 10 + radius * 2);
        canvasCtx.lineTo(centerX + 20, centerY - 10 + radius * 2);
        canvasCtx.stroke();
        
        canvasCtx.restore();
    }
    
    // Simulate detection (replace with actual ML model integration)
    function simulateDetection() {
        if (!isListening) return;
        
        // Generate random values for demonstration
        const values = [
            Math.random() * 100,
            Math.random() * 30, // Lower probability for collision
            Math.random() * 50, // Lower probability for horn
            Math.random() * 40  // Lower probability for tire screech
        ];
        
        // Update progress bars and percentages
        progressBars.forEach((bar, index) => {
            const value = values[index];
            bar.style.width = `${value}%`;
            bar.style.backgroundColor = getColorForValue(value);
            percentages[index].textContent = `${Math.round(value)}%`;
        });
        
        // Continue simulation
        if (isListening) {
            setTimeout(simulateDetection, 2000);
        }
    }
    
    // Helper function to get color based on value
    function getColorForValue(value) {
        if (value < 30) return '#28a745'; // Green
        if (value < 70) return '#ffc107'; // Yellow
        return '#dc3545'; // Red
    }

    // Initialize the app
    init();
    
    // Initialize fines data
    let fines = JSON.parse(localStorage.getItem('fines')) || [];
    if (fines.length === 0) {
        // Add sample data if no data exists
        fines = [...sampleFines];
        saveFines();
    }
    
    // Modal elements
    const modal = document.getElementById('fineModal');
    const openModalBtn = document.createElement('button');
    openModalBtn.className = 'btn primary';
    openModalBtn.innerHTML = '<i class="fas fa-plus"></i> Issue Fine';
    openModalBtn.onclick = openModal;
    
    // Add the button to the section header
    const sectionHeader = document.querySelector('.section-header');
    if (sectionHeader) {
        sectionHeader.appendChild(openModalBtn);
    }
    
    // Close modal button
    const closeModalBtn = document.querySelector('.close-btn');
    const cancelBtn = document.getElementById('cancelFine');
    
    if (closeModalBtn) {
        closeModalBtn.onclick = closeModal;
    }
    
    if (cancelBtn) {
        cancelBtn.onclick = closeModal;
    }
    
    // Handle form submission
    const fineForm = document.getElementById('fineForm');
    if (fineForm) {
        fineForm.onsubmit = handleFineSubmission;
    }
    
    // Close modal when clicking outside
    window.onclick = function(event) {
        if (event.target === modal) {
            closeModal();
        }
    };
    
    // Render fines table
    renderFinesTable();
    updateStats();
});

// Function to open the modal
function openModal() {
    const modal = document.getElementById('fineModal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

// Function to close the modal
function closeModal() {
    const modal = document.getElementById('fineModal');
    modal.classList.remove('show');
    document.body.style.overflow = '';
    
    // Reset form
    const form = document.getElementById('fineForm');
    if (form) {
        form.reset();
    }
}

// Function to handle form submission
function handleFineSubmission(e) {
    e.preventDefault();
    
    const vehicleNumber = document.getElementById('vehicleNumber').value;
    const vehicleType = document.getElementById('vehicleType').value;
    const violationType = document.getElementById('violationType').value;
    const fineAmount = document.getElementById('fineAmount').value;
    
    // Create new fine object
    const newFine = {
        id: Date.now(),
        vehicleNumber: vehicleNumber.toUpperCase(),
        vehicleType: vehicleType,
        time: new Date(),
        violation: document.getElementById('violationType').options[document.getElementById('violationType').selectedIndex].text,
        amount: parseInt(fineAmount),
        status: 'pending'
    };
    
    // Add to fines array
    fines.unshift(newFine);
    saveFines();
    
    // Update UI
    renderFinesTable();
    updateStats();
    
    // Close modal
    closeModal();
    
    // Show success message
    alert('Fine issued successfully!');
    
    // Trigger fine issued effect in background
    const fineEvent = new CustomEvent('fineIssued', {
        detail: { vehicleNumber: vehicleNumber, amount: fineAmount }
    });
    document.dispatchEvent(fineEvent);
}

// Function to render fines table
function renderFinesTable() {
    const tbody = document.getElementById('finesList');
    if (!tbody) return;
    
    // Clear existing rows
    tbody.innerHTML = '';
    
    if (fines.length === 0) {
        const row = document.createElement('tr');
        row.className = 'no-fines';
        row.innerHTML = '<td colspan="7">No fines issued yet</td>';
        tbody.appendChild(row);
        return;
    }
    
    // Add each fine as a row
    fines.forEach((fine, index) => {
        const row = document.createElement('tr');
        
        // Format time
        const timeString = formatDateTime(fine.time);
        
        // Get vehicle type icon
        const vehicleIcon = getVehicleIcon(fine.vehicleType);
        
        row.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${fine.vehicleNumber}</strong></td>
            <td><i class="${vehicleIcon}"></i> ${capitalizeFirstLetter(fine.vehicleType || '')}</td>
            <td>${timeString}</td>
            <td>${fine.violation}</td>
            <td>₹${fine.amount.toLocaleString()}</td>
            <td><span class="status ${fine.status}">${fine.status}</span></td>
        `;
        
        tbody.appendChild(row);
    });
}
async function predict(){
    let file = document.getElementById("audio").files[0];

    if(!file){
        alert("Please select an audio file first");
        return;
    }

    let form = new FormData();
    form.append("file", file);

    let res = await fetch("http://127.0.0.1:5000/predict", {
        method: "POST",
        body: form
    });

    let data = await res.json();
    document.getElementById("output").innerText = data.result;
}

// Function to update statistics
function updateStats() {
    // Total fines
    document.getElementById('totalFines').textContent = fines.length;
    
    // Today's fines
    const today = new Date().toDateString();
    const todayFines = fines.filter(fine => new Date(fine.time).toDateString() === today).length;
    document.getElementById('todayFines').textContent = todayFines;
    
    // Total amount
    const totalAmount = fines.reduce((sum, fine) => sum + fine.amount, 0);
    document.getElementById('totalAmount').textContent = `₹${totalAmount.toLocaleString()}`;
}

// Function to save fines to localStorage
function saveFines() {
    localStorage.setItem('fines', JSON.stringify(fines));
}

// Helper function to format date and time
function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

// Helper function to get vehicle icon
function getVehicleIcon(vehicleType) {
    switch(vehicleType) {
        case 'car':
            return 'fas fa-car';
        case 'bike':
            return 'fas fa-motorcycle';
        case 'truck':
            return 'fas fa-truck';
        case 'bus':
            return 'fas fa-bus';
        default:
            return 'fas fa-vehicle';
    }
}

// Helper function to capitalize first letter
function capitalizeFirstLetter(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}
