require "application_system_test_case"

class WelcomeTest < ApplicationSystemTestCase
  test "a phone has a menu along the bottom, which opens the sidebar" do
    visit root_url
    assert_no_selector ".klods-bottom-nav"

    on_a_phone do
      visit root_url
      assert_no_selector ".klods-sidebar a"
      click_on "Menu"
      within(".klods-sidebar") { click_on "Make it yours" }
      assert_no_selector ".klods-sidebar a"
    end
  end

  test "follows the visitor's light or dark setting" do
    backgrounds = %w[light dark].map do |setting|
      page.driver.browser.execute_cdp("Emulation.setEmulatedMedia", features: [{name: "prefers-color-scheme", value: setting}])
      visit root_url
      evaluate_script("getComputedStyle(document.body).backgroundColor")
    end
    assert_equal 2, backgrounds.uniq.size
  ensure
    page.driver.browser.execute_cdp("Emulation.setEmulatedMedia", features: [])
  end

  test "every page fits on a small phone" do
    on_a_phone do
      pages.each do |path|
        visit path
        assert_selector "h1"
        page.execute_script("document.querySelectorAll('details').forEach((one) => (one.open = true))")
        assert_equal 360, evaluate_script("document.documentElement.scrollWidth"), "#{path} is too wide"
      end
    end
  end

  test "the security policy doesn't block anything" do
    # Reading the browser's messages also empties them. Other tests in the same browser may have left some.
    page.driver.browser.logs.get(:browser)

    pages.each do |path|
      visit path
      assert_selector "h1"
      assert_equal true, evaluate_script("window.klodsRuby")
      assert_empty page.driver.browser.logs.get(:browser).map(&:message)
    end
  end

  test "API status button navigates to the status endpoint" do
    visit root_url
    click_on "API status"
    assert_current_path "/api/v1/status"
  end

  private

  def pages = NavigationHelper::PAGES.values.map { |path, _| public_send(path) }
end
