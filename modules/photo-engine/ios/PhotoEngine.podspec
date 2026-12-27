Pod::Spec.new do |s|
  s.name           = 'PhotoEngine'
  s.version        = '1.0.0'
  s.summary        = 'Photo thumbnails and Apple Vision labels'
  s.author         = 'Flipbook Cleaner'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '17.0' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'Vision', 'Photos'
  s.source_files   = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
