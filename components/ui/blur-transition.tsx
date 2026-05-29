type Status = 'idle' | 'loading' | 'ready' | 'error';

type Props = {
  status: Status;
  minVisibleMs?: number;
  intensity?: number;
  fadeInMs?: number;
  fadeOutMs?: number;
};

export function BlurTransition(_props: Props) {
  return null;
}
