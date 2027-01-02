import "@hotwired/turbo-rails"
import "controllers"
import "klods-ruby"
import { copyText, toggleSidebar } from "klods-js"

// klods-ruby's script calls these for copy buttons and for "Menu" along the bottom of a phone.
window.klods = { copyText, toggleSidebar }
