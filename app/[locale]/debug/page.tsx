import { notFound } from "next/navigation";

// The old env debugger printed key prefixes; it is gone for good.
export default function Debug() {
    notFound();
}
