# New users start with the assistant panel closed so the page content gets the full width.
class HideAiSidebarByDefault < ActiveRecord::Migration[8.1]
  def change
    change_column_default :users, :show_ai_sidebar, from: true, to: false
  end
end
