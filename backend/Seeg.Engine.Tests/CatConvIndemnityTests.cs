using Seeg.Engine.Dsl;
using Seeg.Engine.Runner;

namespace Seeg.Engine.Tests;

public class CatConvIndemnityTests
{
    sealed class FakeRefs : IReferenceLookups
    {
        public decimal IrppBracket(decimal income, DateOnly payDate) => 0m;
        public decimal ContributionRate(string fundCode, DateOnly payDate) => 0m;
        public decimal SalaryGrid(int catConvId, int echelon, DateOnly payDate)
            => catConvId == 10 && echelon == 1 ? 1_000_000m : 0m;
        public decimal ContractualBase(long employeeId, DateOnly payDate) => 0m;
        public int CatConvId(long employeeId, DateOnly payDate) => employeeId switch
        {
            42 => 10,
            99 => 7,
            _ => 0
        };
        public int Echelon(long employeeId, DateOnly payDate) => 3;
        public decimal FiscalParts(long employeeId) => 1m;
        public decimal CatConvIndemnity(int catConvId, string rubriqueCode, int echelon, DateOnly payDate)
        {
            if (catConvId == 7 && rubriqueCode == "IND_LOGEMENT") return 149_250m;
            if (catConvId == 10 && rubriqueCode == "IND_FONCTION") return 100_000m; // 10% × 1M
            return 0m;
        }
    }

    [Fact]
    public void CatConvIndemnity_Dsl_ResolvesForCurrentEmployee()
    {
        var scope = new PayslipScope();
        var ctx = new PayrollContext(new Dictionary<string, Value>(), scope, new FakeRefs(),
            new DateOnly(2026, 3, 31), employeeId: 42);

        var f = CompiledFormula.Parse("t", 1, "cat_conv_indemnity(\"IND_FONCTION\")");
        Assert.Equal(100_000m, f.Evaluate(ctx).AsNumber());
    }

    [Fact]
    public void ConventionSeeder_MapsToLegacyTransportCode()
    {
        var refs = new FakeRefs();
        var scope = new PayslipScope();
        var amounts = ConventionIndemnitySeeder.Seed(refs, scope, 99, new DateOnly(2026, 3, 31));

        Assert.Equal(149_250m, amounts["IND_LOGEMENT"]);
        Assert.True(scope.TryGetOutput("LOG_T_NIMP", out var v));
        Assert.Equal(149_250m, v);
    }
}
