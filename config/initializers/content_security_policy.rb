# Be sure to restart your server when you modify this file.

# Tells the browser what a page may load, so that if something sneaks into one, it can't run or send
# data anywhere. Everything comes from the app itself. To use something from another site, either copy
# it into vendor/, or add that site here.
#
# See https://guides.rubyonrails.org/security.html#content-security-policy-header
Rails.application.configure do
  config.content_security_policy do |policy|
    policy.default_src :none
    policy.base_uri :none
    policy.connect_src :self
    policy.font_src :self
    policy.form_action :self
    policy.frame_ancestors :none
    # klods draws its small icons with data: addresses.
    policy.img_src :self, :data
    policy.manifest_src :self
    policy.script_src :self
    policy.style_src :self
  end

  # The import map is an inline script, and Turbo adds an inline style, so each response gets a random
  # code of its own that allows just those.
  config.content_security_policy_nonce_generator = ->(_request) { SecureRandom.base64(16) }
  config.content_security_policy_nonce_directives = %w[script-src style-src]
end
