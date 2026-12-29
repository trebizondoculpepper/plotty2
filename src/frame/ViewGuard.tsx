import { Component, type ReactNode } from "react";

interface ViewGuardProps {
  readonly name: string;
  readonly children: ReactNode;
}

/** Says so when a view fails, and keeps the rest of the page working. */
export class ViewGuard extends Component<ViewGuardProps, { readonly failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert">
        <p>
          {this.props.name} can’t be shown because of a mistake in the app. Your story is still
          open, and the rest of the page works.
        </p>
        <button type="button" onClick={() => this.setState({ failed: false })}>
          Try again
        </button>
      </div>
    );
  }
}
