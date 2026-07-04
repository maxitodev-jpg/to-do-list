document.addEventListener('DOMContentLoaded', () => {
    const welcomeScreen = document.getElementById('welcome-screen');
    const formScreen = document.getElementById('form-screen');
    const tasksScreen = document.getElementById('tasks-screen');
    const tasksList = document.querySelector('.tasks-list');
    const filterCategory = document.getElementById('filter-category');

    const btnNewTaskBig = document.querySelector('.new-task-p');
    const btnNewTaskSidebar = document.querySelector('.navbar-item.new-task');
    const btnMyTasksSidebar = document.querySelector('.navbar-item.tasks');
    const taskForm = document.querySelector('.task-form');

    const calendarScreen = document.getElementById('calendar-screen');
    const btnCalendarSidebar = document.querySelector('.navbar-item.calendar');

    let tasks = [];
    let editingId = null; // Variable para saber si estamos creando o editando

    // --- LÓGICA DEL CALENDARIO ---
    
    const monthDisplay = document.getElementById('month-display');
    const calDaysContainer = document.getElementById('cal-days-container');
    const agendaDateDisplay = document.getElementById('agenda-date-display');
    const agendaList = document.getElementById('agenda-list');
    const agendaTaskCount = document.getElementById('agenda-task-count');
    
    // Variables de fecha (Iniciamos en la fecha actual)
    let currentDate = new Date();
    let currentMonth = currentDate.getMonth(); 
    let currentYear = currentDate.getFullYear();
    let selectedDateString = currentDate.toISOString().split('T')[0]; // Formato YYYY-MM-DD

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    function renderCalendar() {
        calDaysContainer.innerHTML = '';
        monthDisplay.innerText = `${monthNames[currentMonth]} ${currentYear}`;

        const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

        // Celdas vacías previas al inicio del mes
        for (let i = 0; i < firstDayOfMonth; i++) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'cal-date empty';
            calDaysContainer.appendChild(emptyDiv);
        }

        // Días del mes
        for (let i = 1; i <= daysInMonth; i++) {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'cal-date';
            
            // Formatear la fecha actual del loop para comparar
            const loopDateString = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            
            dayDiv.innerHTML = `<span class="date-num">${i}</span>`;

            // Marcar si es el día seleccionado
            if (loopDateString === selectedDateString) {
                dayDiv.classList.add('selected');
            }

            // Buscar tareas para este día y pintar puntitos
            const tasksForDay = tasks.filter(t => t.date === loopDateString);
            if (tasksForDay.length > 0) {
                const dotsContainer = document.createElement('div');
                dotsContainer.className = 'task-dots';
                
                tasksForDay.slice(0, 3).forEach(t => { // Máximo 3 puntitos para no saturar
                    const dot = document.createElement('span');
                    // Asignamos color por prioridad (si existe, sino default verde)
                    const prioClass = t.priority === 'high' ? 'prio-high' : (t.priority === 'medium' ? 'prio-med' : 'prio-low');
                    dot.className = `dot ${prioClass}`;
                    dotsContainer.appendChild(dot);
                });
                dayDiv.appendChild(dotsContainer);
            }

            // Evento para seleccionar el día
            dayDiv.addEventListener('click', () => {
                selectedDateString = loopDateString;
                renderCalendar(); // Re-renderiza para mover la selección visual
                renderAgenda();   // Actualiza la columna derecha
            });

            calDaysContainer.appendChild(dayDiv);
        }
    }

    function renderAgenda() {
        // Formatear la fecha para el título (ej: July 14, 2026)
        const [y, m, d] = selectedDateString.split('-');
        agendaDateDisplay.innerText = `${monthNames[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;

        const tasksForDay = tasks.filter(t => t.date === selectedDateString);
        agendaTaskCount.innerText = `${tasksForDay.length} Tasks`;
        agendaList.innerHTML = '';

        if (tasksForDay.length === 0) {
            agendaList.innerHTML = '<p style="color:#a39f62; text-align:center; margin-top:2rem;">No tasks for this day.</p>';
            return;
        }

        tasksForDay.forEach(task => {
            const prioClass = task.priority === 'high' ? 'prio-high' : (task.priority === 'medium' ? 'prio-med' : 'prio-low');
            
            const item = document.createElement('div');
            item.className = 'agenda-item';
            item.innerHTML = `
                <div class="agenda-time">--:--</div> <!-- Por ahora sin hora específica -->
                <div class="agenda-details">
                    <div class="agenda-title-row">
                        <span class="dot ${prioClass}"></span>
                        <h4>${task.title}</h4>
                    </div>
                    <span class="agenda-status pending">Pending</span>
                </div>
            `;
            agendaList.appendChild(item);
        });
    }

    // Controles de mes
    document.getElementById('prev-month')?.addEventListener('click', () => {
        currentMonth--;
        if (currentMonth < 0) { currentMonth = 11; currentYear--; }
        renderCalendar();
    });

    document.getElementById('next-month')?.addEventListener('click', () => {
        currentMonth++;
        if (currentMonth > 11) { currentMonth = 0; currentYear++; }
        renderCalendar();
    });

    // Botón "New Task" desde la agenda
    document.getElementById('btn-agenda-new-task')?.addEventListener('click', () => {
        document.getElementById('task-date').value = selectedDateString; // Pre-llena la fecha
        openForm(new Event('click')); // Reutiliza tu función de abrir formulario
    });

    // Llamamos por primera vez para inicializar
    renderCalendar();
    renderAgenda();

    function changeView(screenToShow) {
        welcomeScreen.style.display = 'none';
        formScreen.style.display = 'none';
        tasksScreen.style.display = 'none';
        calendarScreen.style.display = 'none';
        
        // Esta siempre tiene que ir al final
        screenToShow.style.display = 'flex'; 
    }

    // Renderizar con filtro opcional
    function renderTasks(filter = 'all') {
        tasksList.innerHTML = ''; 

        // Filtrar el array según el select
        const filteredTasks = filter === 'all' 
            ? tasks 
            : tasks.filter(task => task.category === filter);

        if (filteredTasks.length === 0) {
            tasksList.innerHTML = '<p style="text-align:center; color:#a39f62; font-size: 1.5rem;">No tasks found.</p>';
            return;
        }

        filteredTasks.forEach(task => {
            const taskCard = document.createElement('div');
            taskCard.className = 'task-card';
            taskCard.innerHTML = `
                <div class="task-info">
                    <h3>${task.title}</h3>
                    <p>${task.desc || 'No description'}</p>
                    <div class="task-actions">
                        <button class="btn-edit" data-id="${task.id}">Edit</button>
                        <button class="btn-delete" data-id="${task.id}">Delete</button>
                    </div>
                </div>
                <div class="task-meta">
                    <span>${task.date || 'No date'}</span>
                    <br>
                    <small style="color: #637a4e;">${task.category}</small>
                </div>
            `;
            tasksList.appendChild(taskCard);

        });
    }

    // Navegación
    const openForm = (e) => { 
        e.preventDefault(); 
        editingId = null; // Reseteamos por si veníamos de editar
        taskForm.reset();
        document.querySelector('.form-title').innerText = "Create New Task";
        changeView(formScreen); 
    };

    btnNewTaskBig?.addEventListener('click', openForm);
    btnNewTaskSidebar?.addEventListener('click', openForm);
    
    btnMyTasksSidebar?.addEventListener('click', (e) => { 
        e.preventDefault(); 
        renderTasks(filterCategory.value); 
        changeView(tasksScreen); 
    });
    btnCalendarSidebar?.addEventListener('click', (e) => {
    e.preventDefault();
    changeView(calendarScreen);
    });

    // Guardar / Editar Tarea
    taskForm?.addEventListener('submit', (e) => {
        e.preventDefault();

        const taskData = {
            title: document.getElementById('task-title').value,
            desc: document.getElementById('task-desc').value,
            date: document.getElementById('task-date').value,
            category: document.getElementById('task-category').value
        };

        if (editingId) {
            // Modo Edición: Actualizamos la tarea existente
            tasks = tasks.map(t => t.id === editingId ? { ...t, ...taskData } : t);
            editingId = null;
        } else {
            // Modo Creación: Agregamos ID único
            taskData.id = Date.now().toString();
            tasks.push(taskData);
        }

        taskForm.reset();
        renderTasks(filterCategory.value);
        changeView(tasksScreen);
    });

    // Filtrar tareas cuando cambia el select
    filterCategory?.addEventListener('change', (e) => {
        renderTasks(e.target.value);
    });

    // Delegación de eventos para Editar y Borrar (ya que los botones se crean dinámicamente)
    tasksList?.addEventListener('click', (e) => {
        const id = e.target.getAttribute('data-id');

        if (e.target.classList.contains('btn-delete')) {
            tasks = tasks.filter(t => t.id !== id);
            renderTasks(filterCategory.value);
        }

        if (e.target.classList.contains('btn-edit')) {
            const taskToEdit = tasks.find(t => t.id === id);
            if (taskToEdit) {
                // Llenar el formulario con los datos
                document.getElementById('task-title').value = taskToEdit.title;
                document.getElementById('task-desc').value = taskToEdit.desc;
                document.getElementById('task-date').value = taskToEdit.date;
                document.getElementById('task-category').value = taskToEdit.category;
                
                editingId = id; // Guardamos el ID para saber que estamos editando
                document.querySelector('.form-title').innerText = "Edit Task";
                changeView(formScreen);
            }
        }
    });
});