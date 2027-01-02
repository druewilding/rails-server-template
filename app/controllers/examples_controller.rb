class ExamplesController < ApplicationController
  def index
    @message = Message.new
  end

  # There's no database, so this only checks the message and says thank you.
  def create
    @message = Message.new(params.expect(message: %i[name email topic text]))

    if @message.valid?
      redirect_to examples_path, notice: "Thanks, #{@message.name}! Your message passed every check."
    else
      render :index, status: :unprocessable_content
    end
  end
end
