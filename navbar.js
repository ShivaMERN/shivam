// Mobile navbar toggle functionality
function toggleMenu() {
    const nav = document.getElementById('nav');
    const hamburger = document.querySelector('.hamburger');
    
    console.log('Toggle menu clicked'); // Debugging log

    if (nav && hamburger) {
        nav.classList.toggle('active');
        hamburger.classList.toggle('active');
        document.body.classList.toggle('mobile-menu-open');
        console.log('Navbar active state:', nav.classList.contains('active')); // Debugging log
    }
}

// Initialize the toggleMenu function
document.addEventListener("DOMContentLoaded", function() {
    const hamburger = document.querySelector('.hamburger');
    if (hamburger) {
        hamburger.addEventListener('click', toggleMenu);
    }
});
