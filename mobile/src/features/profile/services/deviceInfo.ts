import * as Device from 'expo-device';

const system = [Device.osName, Device.osVersion].filter(Boolean).join(' ');
export const deviceLabel = [Device.modelName, system].filter(Boolean).join(' • ');
