"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

type Props = ComponentProps<"button"> & {
  /** When set, the browser asks this question before sending the form. */
  confirmText?: string;
};

/** A submit button that disables itself while its form is being sent. */
export default function SubmitButton({ confirmText, ...props }: Props) {
  const { pending } = useFormStatus();
  return (
    <button
      {...props}
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (confirmText && !window.confirm(confirmText)) event.preventDefault();
      }}
    />
  );
}
