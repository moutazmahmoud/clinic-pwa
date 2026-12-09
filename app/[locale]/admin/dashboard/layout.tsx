// The admin shell lives in ../layout.tsx so every admin page shares it.
export default function Passthrough({ children }: { children: React.ReactNode }) {
    return children;
}
