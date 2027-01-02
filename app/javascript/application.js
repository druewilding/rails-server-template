import "@hotwired/turbo-rails"
import "controllers"
import "klods-ruby"
import { copyText, toggleSidebar } from "klods-js"

// klods-ruby's script calls these for copy buttons and for "More" in a bottom menu.
window.klods = { copyText, toggleSidebar }

document.addEventListener("click", (e) => {
  const toggle = e.target.closest(".klods-sidebar-toggle")
  if (toggle) toggleSidebar(toggle)
})
