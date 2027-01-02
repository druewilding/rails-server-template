# Pin npm packages by running ./bin/importmap

pin "application"
pin "klods-js" # @4.6.1
pin "klods-ruby", to: "klods-ruby.js"
pin "@hotwired/turbo-rails", to: "turbo.min.js"
pin "@hotwired/stimulus", to: "stimulus.min.js"
pin "@hotwired/stimulus-loading", to: "stimulus-loading.js"
pin_all_from "app/javascript/controllers", under: "controllers"
