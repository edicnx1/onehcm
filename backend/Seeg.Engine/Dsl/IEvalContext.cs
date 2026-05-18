namespace Seeg.Engine.Dsl;

/// <summary>
/// Read-only environment exposed to a formula at evaluation time.
/// The runner is responsible for populating it with payslip-scoped data
/// (inputs, prior outputs, reference look-ups).
/// </summary>
public interface IEvalContext
{
    /// <summary>Look up a variable.  Throws if unknown.</summary>
    Value Get(string name);

    /// <summary>True if the variable exists in the current scope.</summary>
    bool TryGet(string name, out Value value);

    /// <summary>Invoke a built-in or user-registered function.</summary>
    Value Call(string name, IReadOnlyList<Value> args);
}
