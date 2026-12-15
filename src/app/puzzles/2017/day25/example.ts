/** Made up by us, never a real puzzle input. */
export const example = `Begin in state P.
Perform a diagnostic checksum after 45 steps.

In state P:
  If the current value is 0:
    - Write the value 1.
    - Move one slot to the left.
    - Continue with state Q.
  If the current value is 1:
    - Write the value 0.
    - Move one slot to the right.
    - Continue with state R.

In state Q:
  If the current value is 0:
    - Write the value 1.
    - Move one slot to the right.
    - Continue with state R.
  If the current value is 1:
    - Write the value 1.
    - Move one slot to the left.
    - Continue with state Q.

In state R:
  If the current value is 0:
    - Write the value 1.
    - Move one slot to the left.
    - Continue with state P.
  If the current value is 1:
    - Write the value 0.
    - Move one slot to the left.
    - Continue with state Q.
`;
