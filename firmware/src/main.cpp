#include "logger.h"
#include "diagnostics/report.h"
#include "drive/controller.h"
#include <charconv>
#include <iostream>
#include <string_view>

int main(int argc, char* argv[]) {
    if (argc > 1) {
        const std::string_view option(argv[1]);
        if (argc == 4 && option == "--drive") {
            int axes[2]{};
            for (int i = 0; i < 2; ++i) {
                const std::string_view input(argv[i + 2]);
                auto result = std::from_chars(input.data(), input.data() + input.size(), axes[i]);
                if (result.ec != std::errc{} || result.ptr != input.data() + input.size()) return 2;
            }
            drive::Controller controller;
            if (!controller.command(axes[0], axes[1], 0)) return 2;
            auto wheels = controller.output(0);
            std::cout << "{\"left\":" << wheels.left << ",\"right\":" << wheels.right << "}\n";
            return 0;
        }
        if (argc == 2 && option == "--report") {
            std::cout << Diagnostics::report();
            return 0;
        }
        Logger::error("Opcao de diagnostico desconhecida");
        return 2;
    }

    Logger::info("Balloone - Grupo 2");
    Logger::info("Ambiente de teste local");

    Logger::success("Teste de informacao");
    Logger::warning("Aviso simulado");
    Logger::error("Erro simulado para teste de logs");

    Logger::info("");
    Logger::info("Caracteres especiais: [] {} !? %");

    return 0;
}
