Rails.application.routes.draw do
  # Returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", :as => :rails_health_check

  namespace :api do
    namespace :v1 do
      get "status", to: "status#show"
    end
  end

  resources :examples, only: %i[index create]
  root "welcome#index"
end
