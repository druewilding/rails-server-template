# A model without a database. With one, inherit from ApplicationRecord instead, and the rest works the same way.
class Message
  include ActiveModel::Model
  include ActiveModel::Attributes

  TOPICS = ["A question", "An idea", "Just saying hello"].freeze

  attribute :name, :string
  attribute :email, :string
  attribute :topic, :string
  attribute :text, :string

  validates :name, :text, presence: true
  validates :email, format: {with: URI::MailTo::EMAIL_REGEXP, message: "doesn't look like an email address"}
  validates :topic, inclusion: {in: TOPICS, message: "needs choosing"}
end
