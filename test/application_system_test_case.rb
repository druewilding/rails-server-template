require "test_helper"

# Chrome 158+ rejects the "*" origin that Capybara 3.40.0 uses to reset the browser after each test.
# Delete this module, and the prepend below it, once a Capybara release includes the fix.
module CapybaraChromeResetFix
  private

  def execute_cdp(cmd, params = {})
    super
  rescue Selenium::WebDriver::Error::InvalidArgumentError
    raise unless cmd == "Storage.clearDataForOrigin" && params[:origin] == "*"

    super("Network.clearBrowserCookies")
    super(cmd, {origin: session.server_url, storageTypes: "local_storage"}) if session&.server_url
  end
end
Capybara::Selenium::Driver::ChromeDriver.prepend(CapybaraChromeResetFix)

class ApplicationSystemTestCase < ActionDispatch::SystemTestCase
  driven_by :selenium, using: :headless_chrome, screen_size: [1400, 1400] do |driver_options|
    driver_options.add_argument("--disable-search-engine-choice-screen")
    driver_options.add_preference("credentials_enable_service", false)
    driver_options.add_preference("profile.password_manager_leak_detection", false)
  end

  Capybara.default_max_wait_time = 5

  # Chrome's window stops at 500 pixels, so this pretends to be a small phone.
  def on_a_phone
    page.driver.browser.execute_cdp("Emulation.setDeviceMetricsOverride", width: 360, height: 740, deviceScaleFactor: 1, mobile: true)
    yield
  ensure
    page.driver.browser.execute_cdp("Emulation.clearDeviceMetricsOverride")
  end
end
