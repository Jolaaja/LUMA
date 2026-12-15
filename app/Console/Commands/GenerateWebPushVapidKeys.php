<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Minishlink\WebPush\VAPID;

class GenerateWebPushVapidKeys extends Command
{
    protected $signature = 'webpush:generate-vapid-keys';

    protected $description = 'Generate and save VAPID keys for LUMA Web Push';

    public function handle(): int
    {
        $environmentPath = base_path('.env');

        if (! is_file($environmentPath) || ! is_writable($environmentPath)) {
            $this->components->error('The project .env file is missing or not writable.');

            return self::FAILURE;
        }

        $environment = file_get_contents($environmentPath);
        if ($environment === false) {
            $this->components->error('Could not read the project .env file.');

            return self::FAILURE;
        }

        if (preg_match('/^WEBPUSH_VAPID_(PUBLIC|PRIVATE)_KEY=.+$/m', $environment) === 1) {
            $this->components->error('A VAPID key is already configured. Remove both existing VAPID key values before generating a new pair.');

            return self::FAILURE;
        }

        $keys = VAPID::createVapidKeys();
        foreach ([
            'WEBPUSH_VAPID_PUBLIC_KEY' => $keys['publicKey'],
            'WEBPUSH_VAPID_PRIVATE_KEY' => $keys['privateKey'],
        ] as $name => $value) {
            $line = $name.'='.$value;
            $pattern = '/^'.preg_quote($name, '/').'=.*$/m';
            if (preg_match($pattern, $environment) === 1) {
                $updatedEnvironment = preg_replace($pattern, $line, $environment);

                if ($updatedEnvironment === null) {
                    $this->components->error('Could not update the project .env file.');

                    return self::FAILURE;
                }

                $environment = $updatedEnvironment;
            } else {
                $environment = rtrim($environment).PHP_EOL.$line.PHP_EOL;
            }
        }

        if (file_put_contents($environmentPath, $environment, LOCK_EX) === false) {
            $this->components->error('Could not save VAPID keys to the project .env file.');

            return self::FAILURE;
        }

        $this->callSilent('config:clear');
        $this->components->info('VAPID keys were generated and saved privately in .env. Keep the private key secret.');

        return self::SUCCESS;
    }
}
