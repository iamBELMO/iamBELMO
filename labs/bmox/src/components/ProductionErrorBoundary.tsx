import { useDesignTheme } from '@/design/useDesignTheme';
import { Card } from '@/design/Primitives';
import { AppButton } from './Buttons';
import { AppText } from './Typography';
import { logClientError } from '@/lib/production';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { View } from 'react-native';

type Props = { children: ReactNode };
type State = { hasError: boolean };

export class ProductionErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    void logClientError(error, {
      route: 'root.error-boundary',
      metadata: { componentStack: info.componentStack ?? '' },
    });
  }

  private retry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return <ErrorFallback onRetry={this.retry} />;
  }
}
function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  const { colors: c, isRtl } = useDesignTheme();
  return <View style={{ flex: 1, backgroundColor: c.canvas, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
    <Card style={{ width: '100%', maxWidth: 520 }}><AppText variant="eyebrow" tone="accent">BMOX</AppText>
      <AppText variant="h2">{isRtl ? 'لنحاول مجددًا.' : 'Let’s try that again.'}</AppText>
      <AppText tone="secondary">{isRtl ? 'تعذّر فتح هذه الشاشة. أعد المحاولة للمتابعة.' : 'This screen could not open. Try again to continue.'}</AppText>
      <AppButton label={isRtl ? 'إعادة المحاولة' : 'Try again'} onPress={onRetry} />
    </Card>
  </View>;
}
