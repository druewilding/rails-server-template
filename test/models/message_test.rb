require "test_helper"

class MessageTest < ActiveSupport::TestCase
  test "needs a name, a real email address, a topic and some text" do
    assert_predicate Message.new(name: "Ada", email: "ada@example.com", topic: "An idea", text: "More wool."), :valid?

    empty = Message.new
    assert_not_predicate empty, :valid?
    assert_equal %i[email name text topic], empty.errors.attribute_names.sort
  end
end
