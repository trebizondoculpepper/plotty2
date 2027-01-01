import { Component, use, useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { detailsOf } from "../reports/details.ts";
import { FailureContext } from "./failures.ts";
import { TechnicalDetails } from "./TechnicalDetails.tsx";

interface ViewGuardProps {
  readonly name: string;
  readonly children: ReactNode;
}

interface ViewGuardState {
  /** What is shown, which can go on as another view that hasn’t failed. */
  readonly name: string;
  /** What was thrown, which can be anything. */
  readonly failure: { readonly error: unknown } | null;
}

/** Says so when a view fails, and keeps the rest of the page working. */
export class ViewGuard extends Component<ViewGuardProps, ViewGuardState> {
  override state: ViewGuardState = { name: this.props.name, failure: null };

  static getDerivedStateFromProps({ name }: ViewGuardProps, state: ViewGuardState) {
    return name === state.name ? null : { name, failure: null };
  }

  static getDerivedStateFromError(error: unknown): Pick<ViewGuardState, "failure"> {
    return { failure: { error } };
  }

  override render() {
    const { failure } = this.state;
    if (!failure) return this.props.children;
    return (
      <Failed
        name={this.props.name}
        error={failure.error}
        onRetry={() => this.setState({ failure: null })}
      />
    );
  }
}

interface FailedProps {
  readonly name: string;
  readonly error: unknown;
  readonly onRetry: () => void;
}

function Failed({ name, error, onRetry }: FailedProps) {
  const [details] = useState(() =>
    detailsOf({ operation: "show a part of the page", part: name, error }),
  );
  const onFailed = use(FailureContext);
  const tell = useEffectEvent(() => onFailed(name, details));
  useEffect(() => tell(), [details]);
  return (
    <div>
      <p role="alert">
        {name} can’t be shown because of a mistake in the app. Your story is still open, and the
        rest of the page works.
      </p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
      <TechnicalDetails details={details} about={name} />
    </div>
  );
}
