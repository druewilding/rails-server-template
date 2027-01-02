require "test_helper"

class ExamplesPageTest < ActionDispatch::IntegrationTest
  GOOD = {name: "Ada", email: "ada@example.com", topic: "An idea", text: "More wool."}.freeze

  test "shows every example with the code that made it" do
    get examples_url
    assert_response :success

    files = Rails.root.glob("app/views/examples/_*.html.haml")
    assert_select "pre.klods-pre", files.size
    files.each do |file|
      name = file.basename(".html.haml").to_s.delete_prefix("_").dasherize
      assert_equal file.read.strip, css_select("pre##{name}-code").text
    end
  end

  test "thanks whoever fills in the form properly" do
    post examples_url, params: {message: GOOD}
    assert_redirected_to examples_path
    follow_redirect!
    assert_select "#message .klods-alert--success", /Thanks, Ada!/
  end

  test "says what's wrong with the form, and keeps what was typed" do
    post examples_url, params: {message: GOOD.merge(email: "ada", topic: "")}
    assert_response :unprocessable_content
    assert_select "#message .klods-error", 2
    assert_select "input[name='message[email]'][value=ada][aria-invalid=true]"
    assert_select ".klods-sidebar a[href='/examples'][aria-current=page]"
  end
end
