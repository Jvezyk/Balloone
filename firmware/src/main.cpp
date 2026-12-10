#include "logger.h"
#include "diagnostics/report.h"
#include <iostream>
#include <string_view>

int main(int argc, char* argv[]) {
    if (argc > 1) {
        const std::string_view option(argv[1]);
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