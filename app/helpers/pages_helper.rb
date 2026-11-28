module PagesHelper
  # Greeting slot for the household's local time ("morning" until noon,
  # "afternoon" until 18h, then "evening").
  def day_period_key(now = Time.zone.now)
    case now.hour
    when 5...12 then "morning"
    when 12...18 then "afternoon"
    else "evening"
    end
  end
end
