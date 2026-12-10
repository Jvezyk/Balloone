#include "diagnostics/report.h"
#include "core/version.h"

namespace Diagnostics {
    std::string report() {
        return std::string("Diagnostico local\nVersao: ") + Version::diagnostic
            + "\nAmbiente: " + Version::environment
            + "\nValidacao fisica: nao realizada\n";
    }
}
