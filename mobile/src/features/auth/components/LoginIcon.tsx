import { Image } from 'expo-image';

const icons = {
  tower: require('./tower.svg'),
  mail: require('./mail.svg'),
  lock: require('./lock.svg'),
  hidden: require('./hidden.svg'),
  visible: require('./visible.svg'),
  info: require('./info.svg'),
};

export function LoginIcon({ name, size }: { name: keyof typeof icons; size: number }) {
  return <Image source={icons[name]} style={{ width: size, height: size }} contentFit="contain" />;
}
