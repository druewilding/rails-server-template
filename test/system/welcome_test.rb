require "application_system_test_case"

class WelcomeTest < ApplicationSystemTestCase
  test "welcome page renders the full klods layout" do
    visit root_url

    assert_selector "div.klods-page"
    assert_selector "header.klods-header"
    # sidebar may be CSS-hidden on narrow viewports; check it exists in the DOM
    assert_selector "aside.klods-sidebar", visible: :all
    assert_selector "main.klods-content"
    assert_selector "footer.klods-footer"
  end

  test "page has the correct title" do
    visit root_url
    assert_title "Rails Server Template"
  end

  test "welcome heading is visible" do
    visit root_url
    assert_text "Welcome!"
  end

  test "sidebar toggle button is present in the DOM" do
    visit root_url
    # toggle is CSS-hidden on wide viewports; check it exists in the DOM
    assert_selector "button.klods-sidebar-toggle", visible: :all
  end

  test "the sidebar opens on a phone" do
    page.driver.browser.execute_cdp("Emulation.setDeviceMetricsOverride", width: 360, height: 740, deviceScaleFactor: 1, mobile: true)
    visit root_url
    toggle = find("button.klods-sidebar-toggle")
    assert_no_selector ".klods-sidebar a", text: "Forms"
    toggle.click
    assert_selector ".klods-sidebar a", text: "Forms"
  ensure
    page.driver.browser.execute_cdp("Emulation.clearDeviceMetricsOverride")
  end

  test "the security policy doesn't block anything on the page" do
    visit root_url
    assert_selector "h1", text: "Welcome!"
    assert_equal true, evaluate_script("window.klodsRuby")
    assert_empty page.driver.browser.logs.get(:browser).map(&:message)
  end

  test "API status button navigates to the status endpoint" do
    visit root_url
    click_on "API status"
    assert_current_path "/api/v1/status"
  end
end
