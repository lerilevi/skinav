# Generates the Xcode project for the robot (not committed, like ios/).
require 'xcodeproj'
out, source = ARGV
project = Xcodeproj::Project.new(File.join(out, 'Robot.xcodeproj'))
target = project.new_target(:ui_test_bundle, 'Robot', :ios, '16.4')
target.add_file_references([project.main_group.new_file(source)])
target.build_configurations.each do |c|
  c.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.example.robot', 'GENERATE_INFOPLIST_FILE' => 'YES',
    'SWIFT_VERSION' => '5.0', 'CODE_SIGNING_ALLOWED' => 'NO', 'TARGETED_DEVICE_FAMILY' => '1'
  )
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_test_target(target)
scheme.save_as(project.path, 'Robot')
