/**
 * Shared Navbar Component
 * Daffodil International University - Lost & Found Portal
 */
import { APP_NAME, APP_SUBTITLE } from "./constants.js";
import { initAuthListener, logoutUser } from "./auth.js";

export function renderNavbar(activePage = "home") {
  const container = document.getElementById("navbar-container");
  if (!container) return;

  container.innerHTML = `
    <nav class="bg-gradient-to-r from-emerald-800 via-teal-800 to-cyan-900 text-white shadow-md sticky top-0 z-50">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16">
          
          <!-- 1. Left Side (Brand & Logo) -->
          <a href="index.html" class="flex items-center gap-3 group">
            <div class="relative flex items-center justify-center shrink-0">
              <img 
                src="diu-logo.png" 
                alt="DIU Logo" 
                class="h-10 w-auto object-contain rounded bg-white p-1 shadow-sm transition-transform group-hover:scale-105"
                onerror="this.style.display='none'; document.getElementById('diu-logo-fallback').style.display='flex';"
              >
              <div 
                id="diu-logo-fallback" 
                style="display:none;" 
                class="h-10 w-10 rounded bg-white text-emerald-800 font-extrabold text-xs items-center justify-center border border-white/40 shadow-sm"
              >
                DIU
              </div>
            </div>

            <div>
              <div class="font-extrabold text-base sm:text-lg tracking-tight text-white flex items-center gap-2">
                ${APP_NAME}
              </div>
              <div class="text-[11px] text-emerald-200/80 font-medium tracking-wide">
                ${APP_SUBTITLE}
              </div>
            </div>
          </a>

          <!-- 2. Right Side: Exactly 3 Items (Post Lost/Found, My Dashboard, Student Sign In) -->
          <div class="hidden md:flex items-center space-x-3">
            
            <!-- Item A: Post Lost/Found Button -->
            <a 
              href="post-item.html" 
              class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-white shadow transition-all flex items-center gap-1.5 ${activePage === 'post' ? 'ring-2 ring-white/50' : ''}"
            >
              <span>+ Post Lost/Found</span>
            </a>

            <!-- Item B: My Dashboard Link -->
            <a 
              href="dashboard.html" 
              class="px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${activePage === 'dashboard' || activePage === 'my-posts' ? 'text-white bg-white/20 font-bold' : 'text-emerald-100 hover:bg-white/10 hover:text-white'}"
            >
              My Dashboard
            </a>

            <!-- Item C: Student Sign In Button (or Logged-in profile + Logout) -->
            <div id="nav-auth-container" class="flex items-center">
              <span class="text-xs text-emerald-200 animate-pulse">Checking auth...</span>
            </div>

          </div>

          <!-- Mobile Hamburger Toggle -->
          <div class="flex items-center md:hidden">
            <button id="mobile-menu-toggle" class="p-2 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 focus:outline-none">
              <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>

        </div>
      </div>

      <!-- Mobile Dropdown Menu -->
      <div id="mobile-menu" class="hidden md:hidden px-4 pt-2 pb-4 space-y-2 bg-emerald-900 border-t border-emerald-700/60">
        <a href="post-item.html" class="block px-3 py-2 rounded-lg text-sm font-bold bg-emerald-600 text-white text-center">+ Post Lost/Found</a>
        <a href="dashboard.html" class="block px-3 py-2 rounded-lg text-sm font-semibold text-emerald-100 hover:bg-white/10 ${activePage === 'dashboard' || activePage === 'my-posts' ? 'bg-white/10 text-white' : ''}">My Dashboard</a>
        <div id="mobile-auth-container" class="pt-2 border-t border-emerald-800"></div>
      </div>
    </nav>
  `;

  // Attach mobile menu toggle
  const mobileToggle = document.getElementById("mobile-menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  if (mobileToggle && mobileMenu) {
    mobileToggle.addEventListener("click", () => {
      mobileMenu.classList.toggle("hidden");
    });
  }

  // Subscribe to Auth State
  initAuthListener((user, profile) => {
    const desktopAuthBox = document.getElementById("nav-auth-container");
    const mobileAuthBox = document.getElementById("mobile-auth-container");

    if (user) {
      const name = profile?.fullName || user.displayName || "Student";
      const studentId = profile?.studentId ? `(${profile.studentId})` : "";
      
      const loggedInDesktopHtml = `
        <div class="flex items-center gap-2 pl-2 border-l border-white/20">
          <div class="flex flex-col text-right">
            <span class="text-xs font-bold text-white leading-tight truncate max-w-[130px]">${name}</span>
            <span class="text-[10px] text-emerald-200 font-mono">${studentId}</span>
          </div>
          <button id="logout-btn" class="px-3 py-1.5 text-xs font-semibold bg-red-500/80 hover:bg-red-600 text-white rounded-xl transition shadow-sm">
            Logout
          </button>
        </div>
      `;

      const loggedInMobileHtml = `
        <div class="flex items-center justify-between px-3 py-2 bg-emerald-950/40 rounded-lg">
          <div>
            <p class="text-xs font-bold text-white">${name}</p>
            <p class="text-[10px] text-emerald-200 font-mono">${studentId}</p>
          </div>
          <button id="mobile-logout-btn" class="px-3 py-1 text-xs font-semibold bg-red-500 text-white rounded-lg">Logout</button>
        </div>
      `;

      if (desktopAuthBox) desktopAuthBox.innerHTML = loggedInDesktopHtml;
      if (mobileAuthBox) mobileAuthBox.innerHTML = loggedInMobileHtml;

      const handleLogout = async () => {
        try {
          await logoutUser();
          window.location.reload();
        } catch (err) {
          console.error("Logout failed:", err);
        }
      };

      document.getElementById("logout-btn")?.addEventListener("click", handleLogout);
      document.getElementById("mobile-logout-btn")?.addEventListener("click", handleLogout);

    } else {
      const loggedOutDesktopHtml = `
        <a href="auth.html" class="px-4 py-2 text-xs sm:text-sm font-bold bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl transition shadow-sm flex items-center gap-1.5">
          <span>Student Sign In</span>
        </a>
      `;

      const loggedOutMobileHtml = `
        <a href="auth.html" class="block w-full text-center px-4 py-2 text-sm font-bold bg-white text-emerald-900 rounded-lg shadow-sm">
          Student Sign In
        </a>
      `;

      if (desktopAuthBox) desktopAuthBox.innerHTML = loggedOutDesktopHtml;
      if (mobileAuthBox) mobileAuthBox.innerHTML = loggedOutMobileHtml;
    }
  });
}
