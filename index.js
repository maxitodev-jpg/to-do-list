document.addEventListener('DOMContentLoaded', () => {
    // Seleccionar las dos pantallas
    const welcomeScreen = document.querySelector('.principal-content:not(.form-container)');
    const formScreen = document.querySelector('.form-container');

    // Seleccionar los botones (el grande central y el de la sidebar)
    const btnNewTaskBig = document.querySelector('.new-task-p');
    const btnNewTaskSidebar = document.querySelector('.navbar-item.new-task');

    // Función para cambiar de vista
    function showForm(e) {
        e.preventDefault(); // Evita la recarga por el href vacío
        welcomeScreen.style.display = 'none';
        formScreen.style.display = 'flex';
    }

    // Asignar eventos
    if (btnNewTaskBig) {
        btnNewTaskBig.addEventListener('click', showForm);
    }
    if (btnNewTaskSidebar) {
        btnNewTaskSidebar.addEventListener('click', showForm);
    }
    const taskForm = document.querySelector('.task-form');

    if (taskForm) {
        taskForm.addEventListener('submit', (e) => {
            e.preventDefault();
        
            // Captura de los valores del formulario
            const title = document.getElementById('task-title').value;
            const desc = document.getElementById('task-desc').value;
            const date = document.getElementById('task-date').value;
            const category = document.getElementById('task-category').value;
        
            // Estructura de la nueva tarea
            const newTask = { title, desc, date, category };
            console.log('Tarea guardada:', newTask); 
        
            // Resetear formulario y regresar a la vista de bienvenida
            taskForm.reset();
            formScreen.style.display = 'none';
            welcomeScreen.style.display = 'flex';
        });
    }
});

