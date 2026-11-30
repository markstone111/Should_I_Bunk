import { registerWidgetTaskHandler } from 'react-native-android-widget';
import { widgetTaskHandler } from './widgets/widget-task-handler';
import 'expo-router/entry';

// Register headless Android widget task handler for 1-tap home screen interactions
registerWidgetTaskHandler(widgetTaskHandler);
