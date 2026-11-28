require "test_helper"

class PagesHelperTest < ActionView::TestCase
  test "greets by the time of day" do
    assert_equal "morning", day_period_key(Time.zone.parse("2026-11-28 08:00"))
    assert_equal "afternoon", day_period_key(Time.zone.parse("2026-11-28 14:30"))
    assert_equal "evening", day_period_key(Time.zone.parse("2026-11-28 21:00"))
    assert_equal "evening", day_period_key(Time.zone.parse("2026-11-28 02:00"))
  end
end
