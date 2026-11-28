# New households start with the deployment's regional settings (Brazil by
# default) instead of the database's US defaults. These are attribute
# defaults, so anything the caller passes, even "USD", always wins.
module Family::RegionalDefaults
  extend ActiveSupport::Concern

  ATTRIBUTES = %i[currency locale country date_format timezone].freeze

  included do
    ATTRIBUTES.each do |name|
      attribute name, default: -> { Family.regional_default(name) }
    end
  end

  class_methods do
    def regional_default(name)
      configured = (Rails.configuration.x.family_defaults || {})[name]
      configured.presence || columns_hash[name.to_s]&.default
    end
  end
end
