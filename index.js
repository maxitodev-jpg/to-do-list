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
    
    const todayScreen = document.getElementById('today-screen');
    const todayTasksList = document.getElementById('today-tasks-list');
    const todayDateSpan = document.getElementById('today-current-date');
    const btnTodaySidebar = document.querySelector('.navbar-item.today');

    const viewButtons = document.querySelectorAll('.view-btn');
    let currentView = 'month'; // Puede ser 'month', 'week' o 'day'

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
        
        // Convertimos el string a objeto Date para la matemática
        const [y, m, d] = selectedDateString.split('-');
        const selectedDateObj = new Date(y, m - 1, d); 

        if (currentView === 'month') {
            monthDisplay.innerText = `${monthNames[currentMonth]} ${currentYear}`;

            const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
            const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

            // Celdas vacías
            for (let i = 0; i < firstDayOfMonth; i++) {
                const emptyDiv = document.createElement('div');
                emptyDiv.className = 'cal-date empty';
                calDaysContainer.appendChild(emptyDiv);
            }

            // Días del mes
            for (let i = 1; i <= daysInMonth; i++) {
                const loopDateString = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
                calDaysContainer.appendChild(createDayElement(loopDateString, i));
            }
        } 
        
        else if (currentView === 'week') {
            monthDisplay.innerText = `Week of ${monthNames[selectedDateObj.getMonth()]} ${selectedDateObj.getDate()}`;

            // Buscar el domingo de esta semana
            const startOfWeek = new Date(selectedDateObj);
            startOfWeek.setDate(selectedDateObj.getDate() - selectedDateObj.getDay());

            // Dibujar los 7 días
            for (let i = 0; i < 7; i++) {
                const currentDay = new Date(startOfWeek);
                currentDay.setDate(startOfWeek.getDate() + i);
                
                const loopDateString = currentDay.toISOString().split('T')[0];
                const dayDiv = createDayElement(loopDateString, currentDay.getDate());
                dayDiv.style.minHeight = '120px'; // Un poco más alto para esta vista
                
                calDaysContainer.appendChild(dayDiv);
            }
        } 
        
        else if (currentView === 'day') {
            monthDisplay.innerText = `${monthNames[selectedDateObj.getMonth()]} ${selectedDateObj.getDate()}, ${selectedDateObj.getFullYear()}`;
            
            const dayDiv = createDayElement(selectedDateString, selectedDateObj.getDate());
            dayDiv.style.minHeight = '300px'; 
            dayDiv.style.gridColumn = '1 / -1'; // Ocupa todo el ancho
            
            calDaysContainer.appendChild(dayDiv);
        }
    }

    let taskTargetForAction = null; // Guardará la tarea sobre la que operamos temporalmente

    // Cerrar ventana de Ver Tarea
    document.getElementById('view-task-close').addEventListener('click', () => {
        document.getElementById('view-task-modal').classList.remove('active');
    });

    // Cancelar Eliminación
    document.getElementById('modal-cancel-btn').addEventListener('click', () => {
        document.getElementById('confirm-modal').classList.remove('active');
        taskTargetForAction = null;
    });

    // Confirmar Eliminación
    document.getElementById('modal-confirm-btn').addEventListener('click', () => {
        if (taskTargetForAction) {
            tasks = tasks.filter(t => t.id !== taskTargetForAction.id);
            document.getElementById('confirm-modal').classList.remove('active');
            taskTargetForAction = null;
            
            // Refrescar vistas activas
            renderCalendar();
            renderAgenda();
            if (typeof renderTasks === 'function') renderTasks(); // Sincroniza My Tasks si existe la función
        }
    });

    // Función global para inyectar detalles en la interfaz de visualización
    // Función global para inyectar detalles en la interfaz de visualización
    function showTaskDetails(task) {
        if (typeof changeView === 'function' && typeof tasksScreen !== 'undefined') {
            changeView(tasksScreen);
        }
        document.getElementById('view-task-title').innerText = task.title;
        
        // CORREGIDO: Cambiado task.description por task.desc
        document.getElementById('view-task-desc').innerText = task.desc || 'Sin descripción disponible.'; 
        
        document.getElementById('view-task-date').innerText = `📅 ${task.date}`;
        document.getElementById('view-task-time').innerText = `⏰ ${task.time || '--:--'}`;
        
        const prioSpan = document.getElementById('view-task-prio');
        prioSpan.innerText = task.completed ? 'Completed' : 'Pending';
        prioSpan.className = `agenda-status ${task.completed ? 'completed' : 'pending'}`;

        document.getElementById('view-task-modal').classList.add('active');
    }

    // Despliegue dinámico del mini menú contextual
    function openContextMenu(e, task) {
        e.stopPropagation(); // Evita interferencias de otros clics
        document.querySelectorAll('.context-menu').forEach(m => m.remove()); // Limpia menús viejos

        const menu = document.createElement('div');
        menu.className = 'context-menu';
        
        // Lo posicionamos exactamente donde hiciste clic con el mouse
        menu.style.top = `${e.pageY}px`;
        menu.style.left = `${e.pageX}px`;

        menu.innerHTML = `
            <div class="context-menu-item" id="ctx-view">👁️ Ver Tarea</div>
            <div class="context-menu-item" id="ctx-complete">${task.completed ? '⏳ Marcar Pendiente' : '✅ Completar'}</div>
            <div class="context-menu-item" id="ctx-edit">✏️ Editar</div>
            <div class="context-menu-item" id="ctx-delete" style="color: #ff6b6b;">❌ Eliminar</div>
        `;

        document.body.appendChild(menu);

        // Si hacés clic en cualquier otro lado, el menú se destruye
        setTimeout(() => {
            document.addEventListener('click', () => menu.remove(), { once: true });
        }, 10);

        // --- Acciones del menú ---
        menu.querySelector('#ctx-view').addEventListener('click', () => showTaskDetails(task));
        
        menu.querySelector('#ctx-complete').addEventListener('click', () => {
            task.completed = !task.completed;
            renderCalendar();
            renderAgenda();
            if (typeof renderTasks === 'function') renderTasks();
        });
        
        menu.querySelector('#ctx-edit').addEventListener('click', () => {
            if (typeof changeView === 'function' && typeof formScreen !== 'undefined') {
                changeView(formScreen);
                document.getElementById('task-title').value = task.title;
                document.getElementById('task-date').value = task.date;
                if(document.getElementById('task-time')) document.getElementById('task-time').value = task.time || '';
                if(document.getElementById('task-priority')) document.getElementById('task-priority').value = task.priority || 'low';
                if(document.getElementById('task-desc')) document.getElementById('task-desc').value = task.desc || '';
                formScreen.setAttribute('data-edit-id', task.id);
            }
        });
        
        menu.querySelector('#ctx-delete').addEventListener('click', () => {
            taskTargetForAction = task;
            document.getElementById('confirm-modal').classList.add('active');
        });
    }

    // --- FUNCIÓN AUXILIAR PARA CREAR EL DÍA ---
    function createDayElement(loopDateString, dayNumber) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'cal-date';
        dayDiv.innerHTML = `<span class="date-num">${dayNumber}</span>`;

        if (loopDateString === selectedDateString) dayDiv.classList.add('selected');

        // Puntitos de tareas
        const tasksForDay = tasks.filter(t => t.date === loopDateString);
        if (tasksForDay.length > 0) {
            const dotsContainer = document.createElement('div');
            dotsContainer.className = 'task-dots';
            
            tasksForDay.slice(0, 3).forEach(t => {
                const prioClass = t.priority === 'high' ? 'prio-high' : (t.priority === 'medium' ? 'prio-med' : 'prio-low');
                const dot = document.createElement('span');
                dot.className = `dot ${prioClass}`;
                dotsContainer.appendChild(dot);
            });
            dayDiv.appendChild(dotsContainer);
        }

        // Click para seleccionar
        dayDiv.addEventListener('click', () => {
            selectedDateString = loopDateString;
            
            // Sincronizar el mes actual por si clickeamos un día de otro mes en vista semanal
            const newDate = new Date(loopDateString + 'T00:00:00');
            currentMonth = newDate.getMonth();
            currentYear = newDate.getFullYear();
            
            renderCalendar(); 
            renderAgenda();   
        });

        // DRAG & DROP: El Buzón
        dayDiv.addEventListener('dragover', (e) => e.preventDefault());

        dayDiv.addEventListener('drop', (e) => {
            e.preventDefault();
            const taskId = e.dataTransfer.getData('text/plain');
            const draggedTask = tasks.find(t => t.id === taskId);
            
            if (draggedTask) {
                draggedTask.date = loopDateString; 
                renderCalendar();
                renderAgenda();
            }
        });

        return dayDiv;
    }


viewButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        // Sacar clase 'active' a todos y ponérsela al que clickeaste
        viewButtons.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');

        // Cambiar la variable ('month', 'week', o 'day') leyendo el texto del botón
        currentView = e.target.innerText.toLowerCase();
        
        // Volver a dibujar el calendario con la nueva vista
        renderCalendar(); 
    });
});

    function renderAgenda() {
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
            const statusText = task.completed ? 'Completed' : 'Pending';
            const statusClass = task.completed ? 'completed' : 'pending';
            const titleStyle = task.completed ? 'style="text-decoration: line-through; opacity: 0.5;"' : '';

            const item = document.createElement('div');
            item.className = 'agenda-item';
            item.setAttribute('draggable', 'true');
            
            // Drag & Drop
            item.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', task.id);
            });

            item.innerHTML = `
                <div class="agenda-time">${task.time || '--:--'}</div>
                <div class="agenda-details">
                    <div class="agenda-title-row">
                        <span class="dot ${prioClass}"></span>
                        <h4 ${titleStyle}>${task.title}</h4>
                    </div>
                    <span class="agenda-status ${statusClass}">${statusText}</span>
                </div>
            `;

            // CONEXIÓN CLAVE: Al hacer clic en cualquier parte de la tarjeta, abrimos el menú
            item.addEventListener('click', (e) => {
                openContextMenu(e, task);
            });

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
    // ASEGURATE DE QUE ESTÉ 'todayScreen' AL FINAL:
    const screens = [welcomeScreen, formScreen, tasksScreen, calendarScreen, todayScreen]; 
    
    const currentScreen = screens.find(screen => screen.style.display !== 'none');
    if (currentScreen === screenToShow) return;
        // 1. Desvanecemos la pantalla actual bajando su opacidad
        if (currentScreen) {
            currentScreen.style.opacity = '0';
        }

        // 2. Esperamos 300 milisegundos (lo que dura la transición CSS)
        setTimeout(() => {
            // Apagamos el display de todas
            screens.forEach(screen => screen.style.display = 'none');

            // Preparamos la pantalla nueva (invisible pero con estructura armada)
            screenToShow.style.opacity = '0';
            screenToShow.style.display = 'flex';

            // 3. Le damos un respiro pequeñito al navegador y la hacemos aparecer
            setTimeout(() => {
                screenToShow.style.opacity = '1';
            }, 50); 
            
        }, 300);
    }

    // Renderizar con filtro opcional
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
            // Le agregamos la clase 'completed' a la tarjeta si está lista
            taskCard.className = `task-card ${task.completed ? 'completed' : ''}`;
            
            const completeBtnText = task.completed ? 'Pending' : 'Complete';

            taskCard.innerHTML = `
                <div class="task-info">
                    <h3>${task.title}</h3>
                    <p>${task.desc || 'No description'}</p>
                    <div class="task-actions">
                        <button class="view-task-btn-card">View Task</button>
                        <button class="btn-complete">${completeBtnText}</button>
                        <button class="btn-edit" data-id="${task.id}">Edit</button>
                        <button class="btn-delete" data-id="${task.id}">Delete</button>
                    </div>
                </div>
                <div class="task-meta">
                    <!-- Badge en la esquina superior derecha -->
                    <span class="task-status-badge ${task.completed ? 'status-completed' : 'status-pending'}">
                        ${task.completed ? 'Completed' : 'Pending'}
                    </span>
                    <div class="meta-date">
                        <span>${task.date || 'No date'}</span>
                        <br>
                        <small style="color: #637a4e;">${task.category}</small>
                    </div>
                </div>
            `;
            // --- LISTENERS DE LA TARJETA ---

            // Ver Tarea
            taskCard.querySelector('.view-task-btn-card').addEventListener('click', () => {
                showTaskDetails(task); 
            });

            // NUEVO: Alternar estado Completado / Pendiente
            taskCard.querySelector('.btn-complete').addEventListener('click', () => {
                task.completed = !task.completed; // Invierte el booleano
                
                // Refrescamos todo para que impacte el cambio en My Tasks, Calendario y Agenda
                renderTasks(filterCategory.value);
                renderCalendar();
                renderAgenda();
            });

            // Eliminar (Abre la modal, el usuario decide si borrar o no)
            taskCard.querySelector('.btn-delete').addEventListener('click', () => {
                taskTargetForAction = task; 
                document.getElementById('confirm-modal').classList.add('active'); 
            });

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
            category: document.getElementById('task-category').value,
            time: document.getElementById('task-time').value,
            priority: document.getElementById('task-priority').value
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
    // Delegación de eventos para Editar (ya que los botones se crean dinámicamente)
    tasksList?.addEventListener('click', (e) => {
        const id = e.target.getAttribute('data-id');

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
    
    function renderTodayTasks() {
    todayTasksList.innerHTML = '';
    
    // 1. Obtener fecha de hoy local en formato YYYY-MM-DD
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    
    // Mostrar la fecha linda en el encabezado
    todayDateSpan.innerText = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    // 2. Filtrar solo las tareas que coincidan con HOY
    const todayTasks = tasks.filter(task => task.date === todayStr);

    if (todayTasks.length === 0) {
        todayTasksList.innerHTML = '<p style="text-align:center; color:#a39f62; font-size: 1.2rem;">No tasks scheduled for today. Relax!</p>';
        return;
    }

    // 3. Renderizar las tarjetas (reutilizando la misma lógica visual de renderTasks)
    todayTasks.forEach(task => {
        const taskCard = document.createElement('div');
        taskCard.className = `task-card ${task.completed ? 'completed' : ''}`;
        
        taskCard.innerHTML = `
            <div class="task-info">
                <h3>${task.title}</h3>
                <p>${task.desc || 'No description'}</p>
                <div class="task-actions">
                    <button class="view-task-btn-card">View Task</button>
                </div>
            </div>
            <div class="task-meta">
                <span class="task-status-badge ${task.completed ? 'status-completed' : 'status-pending'}">
                    ${task.completed ? 'Completed' : 'Pending'}
                </span>
            </div>
        `;

        // Evento para ver detalles de la tarea
        taskCard.querySelector('.view-task-btn-card').addEventListener('click', () => showTaskDetails(task));
        
        todayTasksList.appendChild(taskCard);   
    });
}
btnTodaySidebar?.addEventListener('click', (e) => {
        e.preventDefault();
        changeView(todayScreen);
        renderTodayTasks();
    });
});


