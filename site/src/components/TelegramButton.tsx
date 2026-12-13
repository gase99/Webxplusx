/** دکمهٔ برجستهٔ ورود به ربات تلگرام صدور لایسنس */
import { TELEGRAM_BOT_URL } from '../config';
import { IconTelegram } from './icons';

interface TelegramButtonProps {
  /** اندازهٔ دکمه */
  size?: 'md' | 'lg';
  className?: string;
  children?: string;
}

export default function TelegramButton({ size = 'md', className = '', children }: TelegramButtonProps) {
  const sizeClasses =
    size === 'lg'
      ? 'px-8 py-4 text-lg rounded-2xl gap-3'
      : 'px-5 py-2.5 text-sm rounded-xl gap-2';

  return (
    <a
      href={TELEGRAM_BOT_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`group inline-flex items-center justify-center font-bold text-white shadow-lg shadow-telegram/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-telegram/40 hover:brightness-110 active:translate-y-0 ${sizeClasses} ${className}`}
      style={{
        background: 'linear-gradient(135deg, #2AABEE 0%, #229ED9 55%, #1b86bd 100%)',
      }}
    >
      <IconTelegram className={`${size === 'lg' ? 'w-7 h-7' : 'w-5 h-5'} transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5`} />
      {children ?? 'ورود به ربات تلگرام'}
    </a>
  );
}
